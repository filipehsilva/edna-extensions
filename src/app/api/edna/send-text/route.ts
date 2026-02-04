import { NextRequest, NextResponse } from "next/server";
import pRetry, { AbortError } from "p-retry";
import type { ButtonConfig, EdnaTextPayload, EdnaSendErrorResponse } from "@/types/edna";
import {
  formatPhoneNumber,
  getObjectIdFromUrl,
  isPublicBitrixLink,
} from "@/lib/edna-utils";
import {
  extractBitrixAuthParams,
  createBitrix24Client,
  createLogger,
  extractWorkflowParams,
} from "@/lib/bitrix-auth";
import { BitrixCRMService } from "@/lib/bitrix-service";

export async function POST(request: NextRequest) {
  const formData = await request.formData();

  const $logger = createLogger("edna-extensions");

  // Extract authentication and workflow parameters
  const authParams = extractBitrixAuthParams(formData);
  const workflowParams = extractWorkflowParams(formData);

  const ednaApiKey = formData.get("properties[EdnaApiKey]") as string;
  const cascadeId = formData.get("properties[CascadeId]") as string;
  const numberTo = formData.get("properties[NumberTo]") as string;
  const headerType = formData.get("properties[HeaderType]") as string;
  const header = formData.get("properties[Header]") as string;
  const text = formData.get("properties[Text]") as string;
  const footer = formData.get("properties[Footer]") as string;

  const buttonType1 = formData.get("properties[buttonType1]") as string;
  const buttonText1 = formData.get("properties[buttonText1]") as string;
  const buttonUrl1 = formData.get("properties[buttonUrl1]") as string;
  const buttonType2 = formData.get("properties[buttonType2]") as string;
  const buttonText2 = formData.get("properties[buttonText2]") as string;
  const buttonUrl2 = formData.get("properties[buttonUrl2]") as string;

  // Initialize Bitrix24 client and service
  const $b24 = createBitrix24Client(authParams);
  const crmService = new BitrixCRMService($b24);

  $b24.setLogger($logger);

  $logger.log("Processing text message via edna", {
    b24Domain: authParams.domain,
    entityId: workflowParams.entityId,
    entityType: workflowParams.entityType,
    numberTo,
    headerType,
  });

  // Process header based on type (for IMAGE, VIDEO, FILE we need to get the download URL)
  let headerUrl: string | null = null;

  if (header && headerType && headerType !== "TEXT") {
    if (isPublicBitrixLink(header)) {
      headerUrl = header;
    } else {
      const objectId = getObjectIdFromUrl(header);

      if (!objectId) {
        $logger.error("ObjectId not found in header URL", { header, headerType });
        return NextResponse.json(
          { error: "ObjectId not found in header URL" },
          { status: 400 },
        );
      }

      try {
        const fileInfo = await crmService.getFileInfo(objectId);
        headerUrl = fileInfo.downloadUrl;

        if (!headerUrl) {
          throw new Error("DOWNLOAD_URL not found in Bitrix24 API response");
        }

        $logger.log("Header file info retrieved from Bitrix24", {
          headerType,
          objectId,
        });
      } catch (error: unknown) {
        const errorMessage =
          error instanceof Error ? error.message : "Unknown error";
        $logger.error("Error retrieving header file from Bitrix24", {
          error: errorMessage,
          objectId,
          headerType,
        });

        await crmService.addWhatsAppErrorComment(
          workflowParams.entityId,
          workflowParams.entityType,
          numberTo,
          `Failed to retrieve header file from Bitrix24 - ${errorMessage}`,
          workflowParams.authorId,
          "Text",
        );

        return NextResponse.json({ ok: true });
      }
    }
  }

  // Process multiple numbers
  const numberList = numberTo.split(",");

  for (let i = 0; i < numberList.length; i++) {
    const number = numberList[i].trim();
    const formattedNumber = formatPhoneNumber(number);

    // Build whatsappContent dynamically
    const whatsappContent: EdnaTextPayload["content"]["whatsappContent"] = {
      contentType: "TEXT",
      text: text,
    };

    // Build header based on type
    if (header) {
      if (!headerType || headerType === "TEXT") {
        whatsappContent.header = { text: header };
      } else if (headerType === "IMAGE" && headerUrl) {
        whatsappContent.header = { imageUrl: headerUrl };
      } else if (headerType === "VIDEO" && headerUrl) {
        whatsappContent.header = { videoUrl: headerUrl };
      } else if (headerType === "FILE" && headerUrl) {
        whatsappContent.header = { documentUrl: headerUrl };
      }
    }

    if (footer) {
      whatsappContent.footer = { text: footer };
    }

    // Build buttons dynamically
    const buttons: Array<ButtonConfig> = [];

    if (buttonType1 && buttonText1) {
      const button1: ButtonConfig = {
        type: buttonType1,
        text: buttonText1,
      };

      if (buttonType1 === "URL" && buttonUrl1) {
        button1.url = buttonUrl1;
      } else if (buttonType1 === "PHONE" && buttonUrl1) {
        button1.phone = buttonUrl1;
      } else if (buttonType1 === "QUICK_REPLY") {
        button1.payload = "1";
      }

      buttons.push(button1);
    }

    if (buttonType2 && buttonText2) {
      const button2: ButtonConfig = {
        type: buttonType2,
        text: buttonText2,
      };

      if (buttonType2 === "URL" && buttonUrl2) {
        button2.url = buttonUrl2;
      } else if (buttonType2 === "PHONE" && buttonUrl2) {
        button2.phone = buttonUrl2;
      } else if (buttonType2 === "QUICK_REPLY") {
        button2.payload = "2";
      }

      buttons.push(button2);
    }

    if (buttons.length > 0) {
      whatsappContent.keyboard = {
        rows: [{ buttons }],
      };
    }

    // Build final payload
    const payload: EdnaTextPayload = {
      requestId: `${workflowParams.workflowId}-${workflowParams.entityId}-${Date.now()}-${i}`,
      cascadeId: cascadeId,
      subscriberFilter: {
        address: formattedNumber,
        type: "PHONE",
      },
      content: {
        whatsappContent,
      },
    };

    // Send to edna with retry
    try {
      await pRetry(
        async () => {
          const response = await fetch(
            "https://app.edna.io/api/cascade/schedule",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "X-API-Key": ednaApiKey,
              },
              body: JSON.stringify(payload),
            },
          );

          if (!response.ok) {
            // Don't retry on client errors (4xx) - they won't succeed on retry
            if (response.status >= 400 && response.status < 500) {
              const errorData = (await response
                .json()
                .catch(() => ({}))) as EdnaSendErrorResponse;
              const error = new Error(
                errorData.detail ||
                  `HTTP ${response.status}: ${response.statusText}`,
              );
              throw new AbortError(error.message);
            }

            // Retry on server errors (5xx) and network issues
            const errorData = (await response
              .json()
              .catch(() => ({}))) as EdnaSendErrorResponse;
            throw new Error(
              errorData.detail ||
                `HTTP ${response.status}: ${response.statusText}`,
            );
          }

          return response.json();
        },
        {
          retries: 3,
          factor: 2,
          minTimeout: 1000,
          maxTimeout: 5000,
          onFailedAttempt: (context) => {
            $logger.warn(
              `Attempt ${context.attemptNumber} failed. ${context.retriesLeft} retries left.`,
            );
          },
        },
      );

      // Add success comment to Bitrix
      await crmService.addWhatsAppSuccessComment(
        workflowParams.entityId,
        workflowParams.entityType,
        formattedNumber,
        text,
        workflowParams.authorId,
        "Text",
      );

      $logger.log("Message sent successfully", {
        formattedNumber,
        requestId: payload.requestId,
      });
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      $logger.error("Error sending message", {
        error: errorMessage,
        formattedNumber,
      });

      // Add error comment to Bitrix
      await crmService.addWhatsAppErrorComment(
        workflowParams.entityId,
        workflowParams.entityType,
        formattedNumber,
        errorMessage,
        workflowParams.authorId,
        "Text",
      );
    }
  }

  return NextResponse.json({ ok: true });
}
