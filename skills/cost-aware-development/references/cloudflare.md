# Cloudflare

Confirm the account and subscriptions. Confirm Workers Paid and the user’s existing hosted Images storage increment separately. Apply each only to projects on the matching account and plan.

- [Workers](https://developers.cloudflare.com/workers/platform/pricing/). Separate incoming requests, CPU and static assets. Check Service Binding calls across Workers.
- [Observability](https://developers.cloudflare.com/observability/pricing/). Check shared ingestion and storage separately. Count new sampled events with metadata and retention. Exclude existing invocation logs from the increase. When a change adds logs, explain in the final reply how the added data affects each shared allowance and when it could cost more, even if traffic is unknown.
- [Email](https://developers.cloudflare.com/email-service/platform/pricing/). Check accepted sends, permanent bounces, API rejections and verified destinations across environments.
- [Images](https://developers.cloudflare.com/images/pricing/). Separate stored originals, delivered images and unique transformations. Check storage increments, response status and size, delivery URLs and bindings.
- Check [Hyperdrive](https://developers.cloudflare.com/hyperdrive/platform/pricing/) separately from database charges. Check [rate limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) separately from Worker usage.
