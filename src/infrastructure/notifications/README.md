# Push notifications

```ts
constructor(private readonly push: PushNotificationService) {}

const { failures } = await this.push.sendToTokens(tokens, { title, body, data: { orderId: '42' } });
```

`failures` names each token that was refused. Delete the ones whose code is
`messaging/registration-token-not-registered`.

Set `NOTIFICATIONS_FIREBASE_SERVICE_ACCOUNT` to the service-account JSON, on one line. Without it
`DisabledPushNotificationService` is bound: the app starts, and a send rejects instead of pretending to work. A push
should not fail the request that caused it, so catch that error where you send.

For another provider, extend `PushNotificationService` and bind it in `push-notification.module.ts`.
