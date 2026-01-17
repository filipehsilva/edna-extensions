import { NextRequest, NextResponse } from "next/server";
import { B24Hook, LoggerBrowser } from "@bitrix24/b24jssdk";
import pRetry from "p-retry";
import type { ButtonConfig, EdnaPayload } from "@/types/edna";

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
  const header = formData.get("properties[Header]") as string;
  const text = formData.get("properties[Text]") as string;
  const footer = formData.get("properties[Footer]") as string;
  
  const buttonType1 = formData.get("properties[buttonType1]") as string;
  const buttonText1 = formData.get("properties[buttonText1]") as string;
  const buttonUrl1 = formData.get("properties[buttonUrl1]") as string;
  const buttonType2 = formData.get("properties[buttonType2]") as string;
  const buttonText2 = formData.get("properties[buttonText2]") as string;
  const buttonUrl2 = formData.get("properties[buttonUrl2]") as string;
  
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

  $logger.log("Processing text message via edna", {
    entityId,
    entityType,
    numberTo,
  });

  // Process multiple numbers
  const numberList = numberTo.split(",");

  for (let i = 0; i < numberList.length; i++) {
    const number = numberList[i].trim();
    const cleanedNumber = number.replace(/\D/g, "");

    // Format number with Portugal country code if needed
    const formattedNumber = (() => {
      if (cleanedNumber.length === 9 && cleanedNumber.startsWith('9')) {
        return '351' + cleanedNumber;
      }
      return cleanedNumber;
    })();

    // Build whatsappContent dynamically
    const whatsappContent: EdnaPayload["content"]["whatsappContent"] = {
      contentType: "TEXT",
      text: text,
    };

    if (header) {
      whatsappContent.header = { text: header };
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
    const payload: EdnaPayload = {
      requestId: `${workflowId}-${entityId}-${Date.now()}-${i}`,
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
            "<img src='https://apps.br24.io/whatsapp/api/resources/images/whats-24.png'> <b>Text Message sent via WhatsApp</b>\n\n" +
            "<b>To:</b> " + formattedNumber + "\n" +
            "<b>Message:</b> " + text + "\n" +
            "<b>Status:</b> Sent, please confirm in Edna",
          AUTHOR_ID: authorId,
        },
      });

      $logger.log("Message sent successfully", {
        formattedNumber,
        requestId: payload.requestId,
      });
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      $logger.error("Error sending message", {
        error: errorMessage,
        formattedNumber,
      });

      // Add error comment to Bitrix
      await $b24.callMethod("crm.timeline.comment.add", {
        fields: {
          ENTITY_ID: entityId,
          ENTITY_TYPE: entityType,
          COMMENT:
            "<img src='https://apps.br24.io/whatsapp/api/resources/images/whats-24.png'> <b>Text Message NOT sent via WhatsApp</b>\n\n" +
            "<b>To:</b> " + formattedNumber + "\n" +
            "<b>Error:</b> " + errorMessage + "\n" +
            "<b>Status:</b> Not Sent, please check in Edna",
          AUTHOR_ID: authorId,
        },
      });
    }
  }

  return NextResponse.json({ ok: true });
}
