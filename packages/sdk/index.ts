export { WorkspaceSDK } from "./src/core/WorkspaceSDK";
export type { WorkspaceSDKConfig } from "./src/core/WorkspaceSDK";

export { AuthManager } from "./src/core/AuthManager";
export type { ExchangeResult } from "./src/core/AuthManager";

export { ThemeManager } from "./src/core/ThemeManager";

export { EmbedWidget } from "./src/embed/EmbedWidget";
export { EmbedPanel } from "./src/embed/EmbedPanel";
export { EmbedTab } from "./src/embed/EmbedTab";
export { BaseEmbed } from "./src/embed/BaseEmbed";

export { renderContextCard } from "./src/context/ContextCard";
export type {
  TypedContext,
  CRMContext,
  ATSContext,
  DispatchContext,
  FleetContext,
  ERPContext,
} from "./src/context/ContextTypes";

export { verifyWebhookSignature } from "./src/webhooks/WebhookClient";
export type { WorkspaceWebhookPayload, WorkspaceWebhookEvent } from "./src/webhooks/WebhookClient";

export type {
  EmbedMode,
  EmbedOptions,
  ThemeOverrides,
  Conversation,
  SDKUser,
} from "./src/core/types";
