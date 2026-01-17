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
