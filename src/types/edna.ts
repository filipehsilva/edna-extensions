export interface ButtonConfig {
  type: string;
  text: string;
  url?: string;
  phone?: string;
  payload?: string;
}

export interface EdnaPayload {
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
      header?: {
        text: string;
      };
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

export interface BitrixFileData {
  DOWNLOAD_URL: string;
  NAME: string;
  [key: string]: unknown;
}
