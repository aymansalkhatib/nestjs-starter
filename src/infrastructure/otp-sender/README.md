# OTP sender

How one-time codes reach a phone. `OtpService` calls `OtpSender.send(phone, code)` and does not know the channel.

The starter binds `LogOtpSender`, which writes the code to the log. In production it refuses, so a project that forgot
this step neither leaks codes into its logs nor tells users that a message is on its way.

## Connecting a real channel

1. Extend `OtpSender` here, for example on the
   [WhatsApp Cloud API](https://developers.facebook.com/docs/whatsapp/cloud-api) or an SMS gateway. Reject when the
   provider refuses the message: the client is then told that nothing was sent.
2. Bind it in `otp-sender.module.ts`.
3. Add its credentials to a schema in [`../config/schemas/`](../config/schemas), so the app does not start without them.

`OtpService` waits five seconds for an answer. The code stays valid if the message arrives later.
