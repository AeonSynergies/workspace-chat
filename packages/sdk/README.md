# @workspace/sdk

Embeddable, framework-agnostic Integration SDK for Workspace Chat. Lets a
host application (CRM, ATS, dispatch, fleet, ERP, or anything else)
authenticate as one of its own users, link a chat conversation to one of its
own records ("context"), and mount a Workspace Chat surface into its page as
a floating widget, an inline panel, or a full tab.

No framework dependency and (aside from `node:crypto`, used only by the
host-backend webhook helper — see below) no runtime dependencies. For React
bindings, see `@workspace/sdk-react`.

## Install

```sh
npm install @workspace/sdk
```

## Quickstart

```ts
import { WorkspaceSDK } from "@workspace/sdk";

const sdk = new WorkspaceSDK({
  apiKey: "wc_live_...",
  apiUrl: "https://chat.example.com",
  hostUserId: "crm-user-42",
  hostUserName: "Jamie Rivera",
});

// Optional — embed() will run this lazily on first use if you skip it.
await sdk.init();
```

### Widget mode (floating, collapsible, draggable)

```ts
sdk.embed(document.body, {
  mode: "widget",
  context: { entityType: "crm", entityId: "deal_123", entityName: "Acme Co — Renewal" },
});
```

### Panel mode (inline, fills a container — e.g. a sidebar)

```ts
sdk.embed("#chat-sidebar", { mode: "panel" });
```

### Tab mode (fills a full-page route/tab)

```ts
sdk.embed("#chat-tab-root", { mode: "tab" });
```

Call `sdk.destroy()` to tear down whatever is currently mounted (e.g. on
route change / component unmount).

## Theming

`ThemeOverrides` lets a host app blend the embed's **chrome** into its own
page — backgrounds, borders, neutrals, spacing/radii — via CSS custom
properties applied as inline styles on the embed's root element:

| Token | CSS variable |
| --- | --- |
| `background` | `--wcsdk-background` |
| `surface` | `--wcsdk-surface` |
| `card` | `--wcsdk-card` |
| `border` | `--wcsdk-border` |
| `text1` / `text2` / `text3` | `--wcsdk-text-1` / `-2` / `-3` |
| `radius` | `--wcsdk-radius` |
| `spacing` | `--wcsdk-spacing` |

```ts
sdk.setTheme({ background: "#0b0d12", surface: "#131722", border: "#232838" });
// or per-embed:
sdk.embed("#chat-sidebar", { mode: "panel", theme: { border: "#232838" } });
```

**Brand colors are not themeable.** `#1558D0` (blue) and `#0F8A78` (teal)
are Workspace Chat's actual brand colors, exposed internally as
`--wcsdk-brand-primary`/`--wcsdk-brand-secondary`. They identify the product
inside your page and cannot be overridden — a `primary`/`secondary` key in
`ThemeOverrides` is rejected by the type system, and if one arrives anyway
(e.g. from untyped JS) it's dropped at runtime with a `console.warn`. Theme
injection exists so *your* chrome blends in, not so the product's identity
can be white-labeled away.

## Context linking

Each conversation can be linked to a record in your own system ("context").

```ts
const { conversation, created } = await sdk.createContext(
  "crm",
  "deal_123",
  "Acme Co — Renewal",
  { company: "Acme Co", dealStage: "negotiation", ownerName: "Jamie Rivera" },
);

const existing = await sdk.getContext("crm", "deal_123"); // null if unlinked
```

Five typed context shapes are exported for building/reading the `metadata`
blob with real field names instead of `Record<string, unknown>`:

```ts
import type {
  CRMContext, ATSContext, DispatchContext, FleetContext, ERPContext,
} from "@workspace/sdk";

const crm: CRMContext = { entityType: "crm", entityId: "deal_123", entityName: "Acme Co — Renewal", dealStage: "negotiation" };
const ats: ATSContext = { entityType: "ats", entityId: "cand_9", entityName: "Alex Kim", candidateStage: "onsite" };
const dispatch: DispatchContext = { entityType: "dispatch", entityId: "job_55", entityName: "HVAC repair #55", jobStatus: "en_route" };
const fleet: FleetContext = { entityType: "fleet", entityId: "veh_7", entityName: "Truck 7", status: "active" };
const erp: ERPContext = { entityType: "erp", entityId: "ord_200", entityName: "Order #200", status: "backordered" };
```

These types are a client-side convenience — the wire contract to
`POST /api/sdk/context` / `GET /api/sdk/context/:entityType/:entityId`
always uses `entityType`/`entityId`/`entityName`/`metadata: Record<string,
unknown>`.

## Webhook verification (on your OWN backend)

Workspace Chat's backend can POST events to a webhook URL you configure,
signed with `x-workspace-signature: sha256=<hex HMAC-SHA256 of the raw
body>` and `x-workspace-event: <event name>`. `verifyWebhookSignature` is a
receiving/verification helper for **your backend** — it does not send
anything. Because it runs server-side (not inside the embedded browser
page), it uses Node's built-in `crypto` module and is synchronous.

```ts
import express from "express";
import { verifyWebhookSignature } from "@workspace/sdk";

const app = express();

app.post(
  "/webhooks/workspace-chat",
  express.raw({ type: "application/json" }), // keep the RAW body — needed for signature verification
  (req, res) => {
    const rawBody = req.body.toString("utf8");
    const signature = req.header("x-workspace-signature") ?? "";

    if (!verifyWebhookSignature(rawBody, signature, process.env.WORKSPACE_CHAT_WEBHOOK_SECRET!)) {
      return res.status(401).json({ error: "invalid signature" });
    }

    const { event, payload, deliveredAt } = JSON.parse(rawBody);
    // handle event: "message.created" | "sms.sent" | "sms.received" | "contact.created" | "conversation.created"
    res.status(200).end();
  },
);
```

> Because this helper imports `node:crypto`, only import `@workspace/sdk` for
> it from server code — a browser bundle that never calls
> `verifyWebhookSignature` can typically tree-shake it away, but some
> bundlers will still choke on the unresolved `node:crypto` specifier. If
> that happens in your setup, isolate the webhook-verification import to a
> server-only file/build target.

## Mounting strategy

`embed()` builds a plain `<div>` subtree directly into the host page's DOM
(styled via the CSS custom properties above), rather than an `<iframe>`
pointing at a hosted embed-frame URL. This SDK version has no deployed
embed-frame endpoint to target, and direct-DOM mounting is the simplest way
to make widget/panel/tab structurally real (real mount/unmount, real drag
behavior, real theming) without one. The tradeoff is no iframe isolation —
see `packages/sdk/src/embed/BaseEmbed.ts` for the full rationale. iframe
isolation is the intended follow-up once a hosted embed-frame exists.

## Roadmap

This version of the SDK handles **auth, theming, context linking, and mount
lifecycle** for all three embed modes. It does **not** yet render live chat
messages inside the embed — each embed mode shows an honest placeholder body
("Workspace Chat — `<context entity name>` · connected as `<user>`")
instead. Rendering the actual chat surface (message list, composer,
attachments, realtime updates) inside the embed is the next iteration; it
will likely require either an iframe pointed at a real hosted embed-frame
route, or a lighter-weight remote UI bundle, once one exists to target.
