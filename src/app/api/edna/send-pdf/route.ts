import { NextRequest, NextResponse } from "next/server";
import { B24Hook, LoggerBrowser } from "@bitrix24/b24jssdk";
import pRetry from "p-retry";
import type { EdnaPdfPayload, BitrixFileData } from "@/types/edna";
import { formatPhoneNumber, getObjectIdFromUrl, isPublicBitrixLink } from "@/lib/edna-utils";

export async function POST(request: NextRequest) {
  const formData = await request.formData();

  const $logger = LoggerBrowser.build(
    "edna-extensions",
    process.env.NODE_ENV === "development",
  );

  // Extract webhook data
  const domain = formData.get("auth[domain]") as string;
  const userId = formData.get("auth[user_id]") as string;
  
  const ednaApiKey = formData.get("properties[EdnaApiKey]") as string;
  const cascadeId = formData.get("properties[CascadeId]") as string;
  const numberTo = formData.get("properties[NumberTo]") as string;
  const text = formData.get("properties[Text]") as string;
  let fileName = formData.get("properties[FileName]") as string || "Document";
  const driveLink = formData.get("properties[DriveLinkToFile]") as string;
  
  const workflowId = formData.get("workflow_id") as string;
  const entityType = formData.get("document_type[2]") as string;
  const documentId = formData.get("document_id[2]") as string;
  const authorId = formData.get("auth[user_id]") as string;

  const entityId = parseInt(documentId.split('_').pop() || "0");
  
  const $b24 = new B24Hook({
    b24Url: `https://${domain}`,
    userId: Number(userId),
    secret: process.env.BITRIX24_WEBHOOK_SECRET || "",
  });

  $logger.log("Processing PDF message via edna", {
    entityId,
    entityType,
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
        { status: 400 }
      );
    }

    try {
      const fileResult = await $b24.callMethod("disk.file.get", {
        id: objectId,
      });

      const fileData = fileResult.getData() as unknown as BitrixFileData;
      downloadUrl = fileData.DOWNLOAD_URL;
      fileName = fileData.NAME || fileName;

      if (!downloadUrl) {
        throw new Error("DOWNLOAD_URL not found in Bitrix24 API response");
      }

      $logger.log("File info retrieved from Bitrix24", {
        fileName,
        objectId,
      });
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      $logger.error("Error retrieving file from Bitrix24", {
        error: errorMessage,
        objectId,
      });

      await $b24.callMethod("crm.timeline.comment.add", {
        fields: {
          ENTITY_ID: entityId,
          ENTITY_TYPE: entityType,
          COMMENT:
            "<img src='https://apps.br24.io/whatsapp/api/resources/images/whats-24.png'> <b>PDF Message NOT sent via WhatsApp</b>\n\n" +
            "<b>Error:</b> Failed to retrieve file from Bitrix24 - " + errorMessage + "\n" +
            "<b>Status:</b> Not Sent",
          AUTHOR_ID: authorId,
        },
      });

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
      requestId: `${workflowId}-${entityId}-${Date.now()}-${i}`,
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
          const response = await fetch("https://app.edna.io/api/cascade/schedule", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-API-Key": ednaApiKey,
            },
            body: JSON.stringify(payload),
          });

          if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(
              errorData.message || `HTTP ${response.status}: ${response.statusText}`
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
            $logger.warn(`Attempt ${context.attemptNumber} failed. ${context.retriesLeft} retries left.`);
          },
        }
      );

      // Add success comment to Bitrix
      await $b24.callMethod("crm.timeline.comment.add", {
        fields: {
          ENTITY_ID: entityId,
          ENTITY_TYPE: entityType,
          COMMENT:
            "<img src='https://apps.br24.io/whatsapp/api/resources/images/whats-24.png'> <b>PDF Message sent via WhatsApp</b>\n\n" +
            "<b>To:</b> " + formattedNumber + "\n" +
            "<b>File:</b> " + fileName + "\n" +
            "<b>Message:</b> " + text + "\n" +
            "<b>Status:</b> Sent, please confirm in Edna",
          AUTHOR_ID: authorId,
        },
      });

      $logger.log("PDF message sent successfully", {
        formattedNumber,
        fileName,
        requestId: payload.requestId,
      });
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      $logger.error("Error sending PDF message", {
        error: errorMessage,
        formattedNumber,
      });

      // Add error comment to Bitrix
      await $b24.callMethod("crm.timeline.comment.add", {
        fields: {
          ENTITY_ID: entityId,
          ENTITY_TYPE: entityType,
          COMMENT:
            "<img src='https://apps.br24.io/whatsapp/api/resources/images/whats-24.png'> <b>PDF Message NOT sent via WhatsApp</b>\n\n" +
            "<b>To:</b> " + formattedNumber + "\n" +
            "<b>File:</b> " + fileName + "\n" +
            "<b>Error:</b> " + errorMessage + "\n" +
            "<b>Status:</b> Not Sent, please check in Edna",
          AUTHOR_ID: authorId,
        },
      });
    }
  }

  return NextResponse.json({ ok: true });
}
