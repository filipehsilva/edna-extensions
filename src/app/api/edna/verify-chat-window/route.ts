import { NextRequest, NextResponse } from "next/server";
import pRetry, { AbortError } from "p-retry";
import type {
  EdnaMessageHistoryRequest,
  EdnaMessageHistoryResponse,
  EdnaErrorResponse,
} from "@/types/edna";
import { formatPhoneNumber } from "@/lib/edna-utils";
import {
  extractBitrixAuthParams,
  createBitrix24Client,
  createLogger,
} from "@/lib/bitrix-auth";
import { BitrixCRMService } from "@/lib/bitrix-service";

export async function POST(request: NextRequest) {
  const formData = await request.formData();

  const $logger = createLogger("edna-extensions");

  // Extract authentication parameters
  const authParams = extractBitrixAuthParams(formData);
  const eventToken = formData.get("event_token") as string;

  const ednaApiKey = formData.get("properties[EdnaApiKey]") as string;
  const numberTo = formData.get("properties[NumberTo]") as string;

  // Initialize Bitrix24 client and service
  const $b24 = createBitrix24Client(authParams);
  const crmService = new BitrixCRMService($b24);

  $b24.setLogger($logger);

  $logger.log("Verifying chat window via edna", {
    b24Domain: authParams.domain,
    numberTo,
  });

  // Format phone number
  const formattedNumber = formatPhoneNumber(numberTo.trim());

  // Calculate date 24 hours ago in ISO format
  const dateFrom = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  // Build request payload
  const payload: EdnaMessageHistoryRequest = {
    subscriberFilter: {
      address: formattedNumber,
      type: "PHONE",
    },
    channelTypes: ["WHATSAPP"],
    direction: "IN",
    dateFrom: dateFrom,
  };

  try {
    // Check message history with retry
    const historyResponse = await pRetry(
      async () => {
        const response = await fetch(
          "https://app.edna.io/api/messages/history",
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
              .catch(() => ({}))) as EdnaErrorResponse;
            const error = new Error(
              errorData.error?.message ||
                `HTTP ${response.status}: ${response.statusText}`,
            );
            // Abort retry for client errors
            throw new AbortError(error.message);
          }
          
          // Retry on server errors (5xx) and network issues
          const errorData = (await response
            .json()
            .catch(() => ({}))) as EdnaErrorResponse;
          throw new Error(
            errorData.error?.message ||
              `HTTP ${response.status}: ${response.statusText}`,
          );
        }

        return response.json() as Promise<EdnaMessageHistoryResponse>;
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

    // Check if there are messages in the last 24 hours
    const windowExists = historyResponse.content.length > 0;

    $logger.log("Chat window verification completed", {
      formattedNumber,
      windowExists,
      messagesFound: historyResponse.content.length,
    });

    // Send result back to Bitrix workflow
    await crmService.sendBizprocEvent(eventToken, {
      WindowExists: windowExists,
      ErrorMessage: "",
    });

    $logger.log("Result sent to Bitrix workflow", {
      windowExists,
    });

    return NextResponse.json({ ok: true });
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    $logger.error("Error verifying chat window", {
      error: errorMessage,
      formattedNumber,
    });

    // Send error back to Bitrix workflow
    try {
      await crmService.sendBizprocEvent(eventToken, {
        WindowExists: false,
        ErrorMessage: errorMessage,
      });

      $logger.log("Error sent to Bitrix workflow", {
        errorMessage,
      });
    } catch (sendError: unknown) {
      const sendErrorMessage =
        sendError instanceof Error ? sendError.message : "Unknown error";
      $logger.error("Failed to send error to Bitrix workflow", {
        error: sendErrorMessage,
      });
    }

    return NextResponse.json({ ok: true });
  }
}
