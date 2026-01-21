import { NextRequest, NextResponse } from "next/server";
import pRetry, { AbortError } from "p-retry";
import type { EdnaPdfPayload, EdnaSendErrorResponse } from "@/types/edna";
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
  const text = formData.get("properties[Text]") as string;
  let fileName = (formData.get("properties[FileName]") as string) || "Document";
  const driveLink = formData.get("properties[DriveLinkToFile]") as string;

  // Initialize Bitrix24 client and service
  const $b24 = createBitrix24Client(authParams);
  const crmService = new BitrixCRMService($b24);

  $b24.setLogger($logger);

  $logger.log("Processing PDF message via edna", {
    b24Domain: authParams.domain,
    entityId: workflowParams.entityId,
    entityType: workflowParams.entityType,
    numberTo,
    fileName,
  });

  // Get document download URL
  let downloadUrl = driveLink;

  if (!isPublicBitrixLink(driveLink)) {
    const objectId = getObjectIdFromUrl(driveLink);

    if (!objectId) {
      $logger.error("ObjectId not found in URL", { driveLink });
      return NextResponse.json(
        { error: "ObjectId not found in URL" },
        { status: 400 },
      );
    }

    try {
      const fileInfo = await crmService.getFileInfo(objectId);
      downloadUrl = fileInfo.downloadUrl;
      fileName = fileInfo.fileName || fileName;

      if (!downloadUrl) {
        throw new Error("DOWNLOAD_URL not found in Bitrix24 API response");
      }

      $logger.log("File info retrieved from Bitrix24", {
        fileName,
        objectId,
      });
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      $logger.error("Error retrieving file from Bitrix24", {
        error: errorMessage,
        objectId,
      });

      await crmService.addWhatsAppErrorComment(
        workflowParams.entityId,
        workflowParams.entityType,
        numberTo,
        `Failed to retrieve file from Bitrix24 - ${errorMessage}`,
        workflowParams.authorId,
        "PDF",
      );

      return NextResponse.json({ ok: true });
    }
  }

  // Process multiple numbers
  const numberList = numberTo.split(",");

  for (let i = 0; i < numberList.length; i++) {
    const number = numberList[i].trim();
    const formattedNumber = formatPhoneNumber(number);

    // Build final payload
    const payload: EdnaPdfPayload = {
      requestId: `${workflowParams.workflowId}-${workflowParams.entityId}-${Date.now()}-${i}`,
      cascadeId: cascadeId,
      subscriberFilter: {
        address: formattedNumber,
        type: "PHONE",
      },
      content: {
        whatsappContent: {
          contentType: "TEXT",
          text: text,
          header: {
            documentName: fileName,
            documentUrl: downloadUrl,
          },
        },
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
        `File: ${fileName}\n${text}`,
        workflowParams.authorId,
        "PDF",
      );

      $logger.log("PDF message sent successfully", {
        formattedNumber,
        fileName,
        requestId: payload.requestId,
      });
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      $logger.error("Error sending PDF message", {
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
        "PDF",
      );
    }
  }

  return NextResponse.json({ ok: true });
}
