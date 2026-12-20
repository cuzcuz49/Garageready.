# Garage Ready / 918 AutoEarn merchant profile
© Matthew Blake Ward / 918 Technologies.

## Status
Square hosted checkout adapter, signed webhook/remote order verification, fixed $9.99 catalog price, persistent SQLite order ledger, private receipt and ZIP release after completed verified payment. This is a separately configured instance of 918 AutoEarn; no original service/database/payout is changed. Card checkout is the default, Cash App Pay opt-in only. The user's previously stated Cash App recipient is $dcampbell49; a Cashtag is **not** a payout account configuration. No live payment or actual deposit has been verified. Do not send money to a Cashtag expecting automatic delivery.

The production deployment must be a persistent HTTPS host (e.g. the owner's Lenovo behind a supported HTTPS reverse proxy). GitHub Pages is static and not a commerce host; keep storefront, credentials, order database and protected product delivery on the merchant backend. Hosting may incur costs. Standard payment processing fees may apply. The public build source is not a secrecy boundary; the generation script creates the original workbook locally and the service gates its own packaged ZIP downloads.

## Build and verify against the existing AutoEarn artifact
Recover the exact saved `918-AutoEarn_v1.0.0.zip` by owner-authorized means (Library ID libfile_2aa01c97221c8191af9731609e868f92). The installer verifies SHA-256 before use:
```sh
python3 install_profile.py /path/918-AutoEarn_v1.0.0.zip ./garage-store
python3 test_integration.py /path/918-AutoEarn_v1.0.0.zip
python3 verify_provider.py /path/918-AutoEarn_v1.0.0.zip
python3 test_affiliate.py
cd garage-store
AUTOEARN_MODE=demo AUTOEARN_ORIGIN=http://127.0.0.1:9181 AUTOEARN_DB=./state/demo.sqlite python3 autoearn.py serve --port 9181
```
The demo is explicitly marked, simulates money, and tests delivery. No real money. Do not expose the demo publicly as a payment service.

## Provider configuration (Square)
1. Use an eligible US Square merchant account. In its developer console, obtain the application sandbox token, location ID and webhook signing key. Use a private environment file (not source or chat). Configure an isolated database and HTTPS storefront origin. Configure Square payment.created/payment.updated/refund.created/refund.updated at the exact storefront URL /webhook/square.
2. Set AUTOEARN_MODE=sandbox, SQUARE_ACCESS_TOKEN, SQUARE_LOCATION_ID, SQUARE_WEBHOOK_SIGNATURE_KEY and AUTOEARN_ORIGIN. The adapter creates hosted checkout, never handles card data. Verify a test order, signed webhook, provider retrieval, and correct ZIP; test missing/invalid/refunded payments. Demo and mock provider tests do not establish external sandbox connectivity.
3. After merchant verification, support/refund, tax and final terms review, confirm actual settlement account in Square yourself. Set a separate production DB, live credentials, AUTOEARN_SUPPORT_EMAIL, AUTOEARN_LIVE_ACK=YES, AUTOEARN_POLICY_ACK=YES, AUTOEARN_CONFIRMED_PAYOUT=YES and AUTOEARN_MODE=live. Default GARAGE_CASH_APP_PAY=NO; optionally set YES only after verifying payment method availability. Actual bank/payout configuration is done by the account owner in the payment provider. Never place credentials in GitHub.
4. Deploy behind a trusted proxy, using the generated dedicated service file /opt/garage-autoearn and port 9181. Keep backups of SQLite and the exact immutable product ZIP. Validate the customer-facing storefront and provider settlement before announcing live sales. The service starts a reconciliation thread and verifies on download; no browser return parameter can grant delivery. The exact price verification assumes no checkout-added tax/tips/fees; configure lawful pricing/tax before live.
5. Only after the hosted merchant URL is verified should the free app link to it from a commerce-compatible host. No direct Cashtag link, no manual payment instructions on GitHub Pages.

Official provider docs: https://developer.squareup.com/reference/square/checkout-api/create-payment-link ; https://developer.squareup.com/docs/webhooks/step3validate ; https://developer.squareup.com/reference/square/payments-api/get-payment ; https://developer.squareup.com/docs/payments-api/take-payments/cash-app-payments .

## Affiliate program
The generated profile has an empty private affiliates.json registry. Add only approved merchant-program links using records with id, title, program, url (HTTPS), approved:true. The store discloses commission relationships and exposes only configured links. The server redirects to approved URLs and increments aggregate clicks (no personal identifiers); clicks do not equal earnings. External conversion/commission settlement requires the network's approved account and actual reports; no program enrollment or revenue is asserted.

## Evidence
See ../evidence/autoearn-integration.txt and ../evidence/autoearn-provider.txt. Mock checkout and payment/refund events exercised; HTTP demo served the real ZIP and refused unpaid or tampered downloads. Live blocked without credentials.
