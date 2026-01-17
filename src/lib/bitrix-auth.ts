import { B24OAuth, LoggerBrowser, EnumAppStatus } from "@bitrix24/b24jssdk";

/**
 * Interface for Bitrix24 authentication parameters extracted from formData
 */
export interface BitrixAuthParams {
  applicationToken: string;
  userId: number;
  memberId: string;
  accessToken: string;
  refreshToken: string;
  expires: number;
  expiresIn: number;
  scope: string;
  domain: string;
  clientEndpoint: string;
  serverEndpoint: string;
  status: (typeof EnumAppStatus)[keyof typeof EnumAppStatus];
}

/**
 * Extract Bitrix24 authentication parameters from FormData
 * Single Responsibility: Only handles auth parameter extraction
 */
export function extractBitrixAuthParams(formData: FormData): BitrixAuthParams {
  return {
    applicationToken: formData.get("auth[application_token]") as string,
    userId: parseInt(formData.get("auth[user_id]") as string),
    memberId: formData.get("auth[member_id]") as string,
    accessToken: formData.get("auth[access_token]") as string,
    refreshToken: formData.get("auth[refresh_token]") as string,
    expires: parseInt(formData.get("auth[expires]") as string),
    expiresIn: parseInt(formData.get("auth[expires_in]") as string),
    scope: formData.get("auth[scope]") as string,
    domain: formData.get("auth[domain]") as string,
    clientEndpoint: formData.get("auth[client_endpoint]") as string,
    serverEndpoint: formData.get("auth[server_endpoint]") as string,
    status: formData.get(
      "auth[status]",
    ) as string as (typeof EnumAppStatus)[keyof typeof EnumAppStatus],
  };
}

/**
 * Factory function to create B24OAuth instance
 * Single Responsibility: Only handles B24OAuth creation
 * Dependency Inversion: Depends on environment configuration
 */
export function createBitrix24Client(authParams: BitrixAuthParams): B24OAuth {
  const clientId = process.env.BITRIX24_CLIENT_ID;
  const clientSecret = process.env.BITRIX24_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error(
      "BITRIX24_CLIENT_ID and BITRIX24_CLIENT_SECRET must be set in environment",
    );
  }

  return new B24OAuth(authParams, { clientId, clientSecret });
}

/**
 * Factory function to create logger instance
 * Single Responsibility: Only handles logger creation
 */
export function createLogger(context: string) {
  return LoggerBrowser.build(context, process.env.NODE_ENV === "development");
}

/**
 * Helper to extract common workflow parameters from formData
 */
export interface WorkflowParams {
  workflowId: string;
  entityType: string;
  documentId: string;
  entityId: number;
  authorId: string;
}

export function extractWorkflowParams(formData: FormData): WorkflowParams {
  const documentId = formData.get("document_id[2]") as string;

  return {
    workflowId: formData.get("workflow_id") as string,
    entityType: formData.get("document_type[2]") as string,
    documentId,
    entityId: parseInt(documentId.split("_").pop() || "0"),
    authorId: formData.get("auth[user_id]") as string,
  };
}
