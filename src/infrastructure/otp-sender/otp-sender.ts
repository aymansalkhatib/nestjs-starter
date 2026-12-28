/**
 * Delivers one-time codes to a phone. Extend it with the channel of your project
 * (WhatsApp Cloud API, an SMS gateway) and bind it in otp-sender.module.ts.
 */
export abstract class OtpSender {
  /** Rejects when the message could not be handed to the provider. */
  abstract send(phone: string, code: string): Promise<void>;
}
