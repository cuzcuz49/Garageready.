# 918 Pay — Garage Ready Square bridge
© Matthew Blake Ward / 918 Technologies. All rights reserved.

## Scope and status
This extension installs into the original saved **918-Pay-v0.1.0.zip**, preserving the sandbox API and ledger. It adds a real Square REST adapter, distinct SQLite order/event tables, API-verified entitlement, signed webhooks, reconciliation and a public merchant checkout/receipt UI. No live credential, payment or settlement is included. The original saved archive and the separate AutoEarn deployment are not changed. Run an isolated 918 Pay installation rather than reusing a sandbox database in production.

The user-provided existing Square checkout https://square.link/u/4zGUlAPS was browser-verified as 918 Technologies, GarageReady, $9.99. In live mode the service requires that exact link to appear in the authorized merchant's payment-link list and its order to match configured location and USD 9.99. It uses NEW, per-order Square hosted checkout links for automated delivery rather than reusing a static link or treating a browser return as proof of payment. The shared link's historical purchases cannot be safely reconciled to our new private receipts. No historical payment is claimed.

The site creates a fixed-price individual checkout using an unguessable receipt token and Square idempotency key; no card or bank credentials enter 918 Pay. On return the receipt polls for verified payment. A download requires retrieval of the specific provider order and payment, matching ID, location, USD totals and COMPLETED status, no refunds, and a pinned workbook SHA-256. Signed event IDs are deduplicated. Refund events revoke future delivery; already downloaded files cannot be recalled. The original Pay sandbox metrics remain explicitly simulated. The separate admin endpoint /api/garage-square reports order counts, not confirmed settlement. Affiliate payouts and live revenue are not represented as verified.

## Build, tests and launch
Requires Node 24+ and Python 3.10+. Recover the owner-authorized original 918-Pay-v0.1.0.zip (SHA256 3b30e4fad9ae75cebc1b0d5d37ee74df3dfa7be2add6e556a5f2eb1398c65977) from Library. From garage-ready/pay-bridge:
```sh
python3 install_pay.py /path/918-Pay-v0.1.0.zip /path/new-pay-instance
node --test bridge.test.mjs
python3 test_installed.py /path/918-Pay-v0.1.0.zip
cd /path/new-pay-instance
npm test
npm start
```
Open http://127.0.0.1:9180/garage/ — disabled mode by default. The installer generates the actual workbook ZIP using the Garage Ready AutoEarn generator and records its SHA-256 in the configuration sample. The existing free toolkit remains on GitHub Pages, not a payment processor. The generated code can be public; keep actual product ZIP, private ledger and credentials off public web roots.

## One-time merchant configuration
1. In Square Developer Console, use the authorized application under the existing 918 Technologies account. Start with a **sandbox token/location** and create a webhook subscription for payment.created/payment.updated/refund.created/refund.updated. Set notification URL exactly to https://YOUR-HOST/garage/webhook/square and save the corresponding signing key in a private environment file.
2. On a persistent HTTPS server with Node 24+, install the generated instance, copy and securely configure garage.env.example (not into Git), set the persistent DB_PATH, localhost HOST and ADMIN_PASSWORD. Use an independently configured, trusted HTTPS reverse proxy. The supplied Caddy route exposes only /garage/*, not sandbox admin, invoices or APIs. Set SECURE_COOKIES=1 and use a unique database and credential set for sandbox and live. The optional systemd example must be adapted to actual service paths and user. Set GARAGE_SQUARE_MODE=sandbox; test actual supported sandbox checkout, verified receipt, webhook retries, refunds and delivery before real money.
3. For production use a distinct live Square token, webhook key, live location and separate database. Required: GARAGE_PAY_ORIGIN=https://your-domain (no subpath), GARAGE_PRODUCT_PATH, GARAGE_PRODUCT_SHA256, GARAGE_SUPPORT_EMAIL, secure admin settings, GARAGE_LIVE_ACK=YES, GARAGE_POLICY_ACK=YES and GARAGE_PAYOUT_ACK=YES after actual merchant eligibility, price/tax/refund/support review and payout account confirmation. These flags are attestations, not proof of settlement. GARAGE_CASH_APP_PAY=NO by default. Enable only if supported and approved.
4. Serve the checkout UI at /garage/ on the merchant domain. Do not publish an unverified backend or add a purchase link to the public free app before sandbox and merchant preflight succeed. A static GitHub Pages site cannot provide a protected, persistent payment ledger; deploy commerce separately. Verify settlement independently in Square Dashboard. Normal processing fees may apply. No actual test payment is authorized by this build.

Required provider permissions include orders read/write and payments read/write as applicable; use least privilege. Square references: https://developer.squareup.com/reference/square/checkout-api/create-payment-link ; https://developer.squareup.com/reference/square/checkout-api/ListPaymentLinks ; https://developer.squareup.com/docs/webhooks/step3validate ; https://developer.squareup.com/reference/square/payments-api/get-payment . Keep secrets outside code, Git, chat, and logs.

## Limitations
This is a single-node, fixed USD 9.99 digital-product implementation. No tax calculator, dispute reconciliation, historic generic-link claim flow, external merchant settlement confirmation, real provider sandbox run or independent security audit. The single worker reconciles bounded batches; configure reverse-proxy rate limiting, backups, monitoring, customer support and refund handling. Receipt capabilities must be kept private. If the process crashes after provider checkout creation but before storing the returned link, a stale unpaid local order may require operator review; the buyer is not sent to an unrecorded checkout. The mock transport tests demonstrate integration logic, not live authorization or funds.
