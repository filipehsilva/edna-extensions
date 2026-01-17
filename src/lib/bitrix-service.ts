import { B24OAuth } from "@bitrix24/b24jssdk";

/**
 * Interface for timeline comment parameters
 */
export interface TimelineCommentParams {
  entityId: number;
  entityType: string;
  comment: string;
  authorId: string;
}

/**
 * Service class for Bitrix24 CRM operations
 * Single Responsibility: Handles only CRM-related operations
 */
export class BitrixCRMService {
  constructor(private b24Client: B24OAuth) {}

  /**
   * Add a comment to CRM timeline
   */
  async addTimelineComment(params: TimelineCommentParams): Promise<void> {
    await this.b24Client.callMethod("crm.timeline.comment.add", {
      fields: {
        ENTITY_ID: params.entityId,
        ENTITY_TYPE: params.entityType,
        COMMENT: params.comment,
        AUTHOR_ID: params.authorId,
      },
    });
  }

  /**
   * Add success comment for WhatsApp message
   */
  async addWhatsAppSuccessComment(
    entityId: number,
    entityType: string,
    phoneNumber: string,
    message: string,
    authorId: string,
    messageType: "Text" | "PDF" | "Image" | "Video",
  ): Promise<void> {
    const comment =
      "<img src='https://apps.br24.io/whatsapp/api/resources/images/whats-24.png'> " +
      `<b>${messageType} Message sent via WhatsApp</b>\n\n` +
      `<b>To:</b> ${phoneNumber}\n` +
      `<b>Message:</b> ${message}\n` +
      "<b>Status:</b> Sent, please confirm in Edna";

    await this.addTimelineComment({
      entityId,
      entityType,
      comment,
      authorId,
    });
  }

  /**
   * Add error comment for failed WhatsApp message
   */
  async addWhatsAppErrorComment(
    entityId: number,
    entityType: string,
    phoneNumber: string,
    error: string,
    authorId: string,
    messageType: "Text" | "PDF" | "Image" | "Video",
  ): Promise<void> {
    const comment =
      "<img src='https://apps.br24.io/whatsapp/api/resources/images/whats-24.png'> " +
      `<b>${messageType} Message NOT sent via WhatsApp</b>\n\n` +
      `<b>To:</b> ${phoneNumber}\n` +
      `<b>Error:</b> ${error}\n` +
      "<b>Status:</b> Not Sent, please check in Edna";

    await this.addTimelineComment({
      entityId,
      entityType,
      comment,
      authorId,
    });
  }

  /**
   * Get file information from Bitrix24 disk
   */
  async getFileInfo(
    fileId: string,
  ): Promise<{ downloadUrl: string; fileName: string }> {
    const result = await this.b24Client.callMethod("disk.file.get", {
      id: fileId,
    });

    const fileData = result.getData().result;
    return {
      downloadUrl: fileData.DOWNLOAD_URL,
      fileName: fileData.NAME,
    };
  }

  /**
   * Send event to bizproc workflow
   */
  async sendBizprocEvent(
    eventToken: string,
    returnValues: Record<string, string | boolean | number>,
  ): Promise<void> {
    await this.b24Client.callMethod("bizproc.event.send", {
      EVENT_TOKEN: eventToken,
      RETURN_VALUES: returnValues,
    });
  }
}
