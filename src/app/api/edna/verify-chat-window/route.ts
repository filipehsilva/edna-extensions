import { NextRequest, NextResponse } from "next/server";
import { B24OAuth, LoggerBrowser, EnumAppStatus } from "@bitrix24/b24jssdk";
import pRetry from "p-retry";
import type { EdnaMessageHistoryRequest, EdnaMessageHistoryResponse, EdnaErrorResponse } from "@/types/edna";
import { formatPhoneNumber } from "@/lib/edna-utils";

export async function POST(request: NextRequest) {
  const formData = await request.formData();

  const $logger = LoggerBrowser.build(
    "edna-extensions",
    process.env.NODE_ENV === "development",
  );

  // Extract webhook data
  const applicationToken = formData.get("auth[application_token]") as string;
  const userId = parseInt(formData.get("auth[user_id]") as string);
  const memberId = formData.get("auth[member_id]") as string;
  const accessToken = formData.get("auth[access_token]") as string;
  const refreshToken = formData.get("auth[refresh_token]") as string;
  const expires = parseInt(formData.get("auth[expires]") as string);
  const expiresIn = parseInt(formData.get("auth[expires_in]") as string);
  const scope = formData.get("auth[scope]") as string;
  const domain = formData.get("auth[domain]") as string;
  const clientEndpoint = formData.get("auth[client_endpoint]") as string;
  const serverEndpoint = formData.get("auth[server_endpoint]") as string;
  const status = formData.get("auth[status]") as string;
  const eventToken = formData.get("event_token") as string;
  
  const ednaApiKey = formData.get("properties[EdnaApiKey]") as string;
  const numberTo = formData.get("properties[NumberTo]") as string;

  // Initialize B24OAuth with webhook data
  const $b24 = new B24OAuth(
    {
      applicationToken,
      userId,
      memberId,
      accessToken,
      refreshToken,
      expires,
      expiresIn,
      scope,
      domain,
      clientEndpoint,
      serverEndpoint,
      status: status as typeof EnumAppStatus[keyof typeof EnumAppStatus],
    },
    {
      clientId: process.env.BITRIX24_CLIENT_ID!,
      clientSecret: process.env.BITRIX24_CLIENT_SECRET!,
    }
  );

  $logger.log("Verifying chat window via edna", {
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
        const response = await fetch("https://app.edna.io/api/messages/history", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-API-Key": ednaApiKey,
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({})) as EdnaErrorResponse;
          throw new Error(
            errorData.error?.message || `HTTP ${response.status}: ${response.statusText}`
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
          $logger.warn(`Attempt ${context.attemptNumber} failed. ${context.retriesLeft} retries left.`);
        },
      }
    );

    // Check if there are messages in the last 24 hours
    const windowExists = historyResponse.content.length > 0;

    $logger.log("Chat window verification completed", {
      formattedNumber,
      windowExists,
      messagesFound: historyResponse.content.length,
    });

    // Send result back to Bitrix workflow
    await $b24.callMethod("bizproc.event.send", {
      event_token: eventToken,
      return_values: {
        WindowExists: windowExists,
        ErrorMessage: "",
      },
    });

    $logger.log("Result sent to Bitrix workflow", {
      windowExists,
    });

    return NextResponse.json({ ok: true });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    $logger.error("Error verifying chat window", {
      error: errorMessage,
      formattedNumber,
    });

    // Send error back to Bitrix workflow
    try {
      await $b24.callMethod("bizproc.event.send", {
        event_token: eventToken,
        return_values: {
          WindowExists: false,
          ErrorMessage: errorMessage,
        },
      });

      $logger.log("Error sent to Bitrix workflow", {
        errorMessage,
      });
    } catch (sendError: unknown) {
      const sendErrorMessage = sendError instanceof Error ? sendError.message : "Unknown error";
      $logger.error("Failed to send error to Bitrix workflow", {
        error: sendErrorMessage,
      });
    }

    return NextResponse.json({ ok: true });
  }
}
