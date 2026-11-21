# Email 首次註冊驗證

這個功能只用於 odo-studio 前台的正常註冊流程，不會修改 CGA，也不會限制直接呼叫 CGA `/auth/register`。

## Cloudflare 資源

1. 建立一個 D1 Database。
2. 在 Cloudflare Pages 專案的 Settings > Bindings 加入 D1 binding：

```text
EMAIL_VERIFICATION_DB
```

3. 套用 [0001_email_verification.sql](../apps/booking-web/d1/migrations/0001_email_verification.sql)。
4. 在 Pages 專案加入以下 Secrets／Variables：

```text
RESEND_API_KEY=<Resend API Key>
EMAIL_OTP_SECRET=<至少 32 bytes 的隨機字串>
EMAIL_FROM=河日 Ode Studio <booking@odestudio.co>
EMAIL_REPLY_TO=odestudio.co@gmail.com
```

Preview 和 Production 環境的 binding 與 secrets 需要分別設定。

## Resend

寄件人使用 `odestudio.co` 前，需要先在 Resend 完成網域驗證。`RESEND_API_KEY` 只能放在 Cloudflare Secret，不可放在 `VITE_` 環境變數。

## API

```http
POST /email-verification/request
Content-Type: application/json

{"email":"user@example.com"}
```

```http
POST /email-verification/verify
Content-Type: application/json

{"email":"user@example.com","code":"123456"}
```

驗證碼為六位數，10 分鐘失效，60 秒後才能重寄，最多可嘗試 5 次。驗證完成後 D1 會立即刪除該筆記錄。

## 本機測試

Vite 開發伺服器不會執行 Pages Functions。可在 `.env.local` 將
`VITE_EMAIL_VERIFICATION_BASE_URL` 指向已部署的 Pages Preview URL，或使用 Wrangler Pages 本機環境測試完整流程。
