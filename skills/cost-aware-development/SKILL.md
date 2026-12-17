---
name: cost-aware-development
description: Use when planning, implementing or reviewing changes that add a charge or could materially affect cost, usage, allowances or subscriptions for Cloudflare, Neon, GitHub Actions or HIBP. Skip unrelated work.
---

# Cost-aware development

Confirm the service from the project or proposed design. Without a relevant billing effect, skip the cost report.

- Identify the billing owner, plan and existing subscriptions. Check which environments share usage. Project evidence takes priority over personal defaults.
- Compare the bill and remaining allowance before and after the change, including other resources that share the limit. Verify exact rates, limits and billing rules in current official sources. If verification fails, say what remains uncertain.
- Check actual usage. Ask for missing facts that affect the decision. If unavailable, give a threshold or range and explain the assumptions. Check whether exceeding a limit adds a charge or stops work.
- Prefer an existing service or simpler cheaper option when it meets the requirements equally well. Avoid cost controls without evidence of a material benefit. Keep raw errors in telemetry and user messages safe.
- Report a small known charge briefly. For a material impact, show the extra cost or limit, scope and any practical saving. Explain trade-offs before implementation. Ask before reducing quality, reliability or visibility, adding latency, complexity, upkeep or provider dependence, or choosing a design that might exceed the budget. Unknown usage or a possible charge alone needs no approval. Continue independent work.

Read only the relevant guides. [Cloudflare](references/cloudflare.md), [Neon](references/neon.md), [GitHub Actions](references/github-actions.md), [HIBP](references/hibp.md).
