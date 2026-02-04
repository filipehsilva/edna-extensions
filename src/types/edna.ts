export interface ButtonConfig {
  type: string;
  text: string;
  url?: string;
  phone?: string;
  payload?: string;
}

export interface EdnaTextHeader {
  text?: string;
  imageUrl?: string;
  videoUrl?: string;
  documentUrl?: string;
}

export interface EdnaTextPayload {
  requestId: string;
  cascadeId: string;
  subscriberFilter: {
    address: string;
    type: "PHONE";
  };
  content: {
    whatsappContent: {
      contentType: "TEXT";
      text: string;
      header?: EdnaTextHeader;
      footer?: {
        text: string;
      };
      keyboard?: {
        rows: Array<{
          buttons: Array<ButtonConfig>;
        }>;
      };
    };
  };
}

export interface EdnaPdfPayload {
  requestId: string;
  cascadeId: string;
  subscriberFilter: {
    address: string;
    type: "PHONE";
  };
  content: {
    whatsappContent: {
      contentType: "TEXT";
      text: string;
      header: {
        documentName: string;
        documentUrl: string;
      };
    };
  };
}

export interface EdnaImagePayload {
  requestId: string;
  cascadeId: string;
  subscriberFilter: {
    address: string;
    type: "PHONE";
  };
  content: {
    whatsappContent: {
      contentType: "TEXT";
      text: string;
      header: {
        imageUrl: string;
      };
    };
  };
}

export interface EdnaVideoPayload {
  requestId: string;
  cascadeId: string;
  subscriberFilter: {
    address: string;
    type: "PHONE";
  };
  content: {
    whatsappContent: {
      contentType: "TEXT";
      text: string;
      header: {
        videoUrl: string;
      };
      footer?: {
        text: string;
      };
    };
  };
}

export interface EdnaMessageHistoryRequest {
  subscriberFilter: {
    address: string;
    type: "PHONE";
  };
  channelTypes: string[];
  direction: "IN" | "OUT";
  dateFrom: string;
}

export interface EdnaMessageHistoryResponse {
  content: Array<{
    messageId: number;
    tenantId: number;
    channelType: string;
    direction: string;
    address: string;
    content: string;
    sentOrReceivedAt: string;
    subjectId: number;
    subjectName: string;
    subscriberId: number;
  }>;
  hasNext: boolean;
}

export interface EdnaErrorResponse {
  error: {
    code: string;
    message: string;
  };
}

export interface EdnaSendErrorResponse {
  title: string;
  detail: string;
}

export interface BitrixFileData {
  DOWNLOAD_URL: string;
  NAME: string;
  [key: string]: unknown;
}
