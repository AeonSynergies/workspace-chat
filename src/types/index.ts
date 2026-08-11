import type React from "react";

/* ============ Domain types ============ */

export type PresenceStatus = "online" | "away" | "offline";

export type Channel = "inapp" | "sms";
export type TabKey = "dms" | "groups" | "broadcast" | "people";
export type RailMode = "chat" | "people" | "files" | "settings";
export type PeopleTab = "members" | "guests" | "contacts";
export type FilesTab = "all" | "images" | "docs" | "other";

export type Conversation = {
  id: string;
  name: string;
  preview: string;
  time: string;
  unread?: number;
  presence?: PresenceStatus;
  defaultChannel: Channel;
  type: "person" | "group" | "broadcast" | "external";
  initials: string;
  color: string;
  subtitle: string;
  external?: boolean;
  // Phone number SMS would go to for this conversation, if one is on file
  // (a linked Contact or member). Undefined means the Composer must block
  // sending over SMS — see Composer.tsx's no-phone inline notice.
  phone?: string;
};

export type ConversationSection = { label: string; items: Conversation[] };
export type ConversationsByTab = Record<TabKey, ConversationSection[]>;

export type MsgCallKind = "INAPP_AUDIO" | "INAPP_VIDEO" | "PHONE";
export type MsgCallStatus = "COMPLETED" | "MISSED" | "FAILED";

export type Msg = {
  id: string;
  from: "me" | "them";
  author?: string;
  text: string;
  time: string;
  channel: Channel;
  status?: "sent" | "delivered" | "read" | "failed";
  reactions?: { emoji: string; count: number }[];
  replies?: { count: number; names: string };
  divider?: { channel: Channel; time: string };
  // Present when this message is a call-record bubble rather than text -
  // see MessageBubble's call_record rendering and messages/service.ts
  // createCallRecord on the backend.
  type?: "text" | "call_record";
  callKind?: MsgCallKind;
  callDuration?: number;
  callStatus?: MsgCallStatus;
  callStartedAt?: string;
};

export type Account = {
  id: string;
  name: string;
  email: string;
  presence: PresenceStatus;
  active: boolean;
  color: string;
  initials: string;
};

export type WorkspaceOption = {
  name: string;
  members: number;
  unread: number;
  active: boolean;
  color: string;
  initials: string;
};

export type PersonRow = {
  name: string;
  color: string;
  initials: string;
  email?: string;
  phone?: string;
  id?: string;
  role?: string;
  status?: string;
};

export type Member = {
  name: string;
  role: string;
  status: PresenceStatus;
  channel: string;
  joined: string;
  color: string;
  initials: string;
  email: string;
  phone: string;
  id: string;
};

export type Guest = {
  name: string;
  status: string;
  joined: string;
  conversations: number;
  color: string;
  initials: string;
};

export type Contact = {
  name: string;
  phone: string;
  status: string;
  invited: string;
  color: string;
  initials: string;
};

export type FileKind = "image" | "doc" | "sheet" | "other";

export type FileItem = {
  name: string;
  type: string;
  size: string;
  by: string;
  convo: string;
  date: string;
  kind: FileKind;
};

export type CallKind = "inapp-audio" | "inapp-video" | "phone";

export type ActiveCall = {
  kind: CallKind;
  // In-app (WebRTC) calls only - identifies the call to the backend's
  // Socket.io signalling (call:accept/end/signal) and Redis session.
  callId?: string;
  // The other in-app participant's userId, for routing call:signal - a
  // 1:1-call simplification (see useCall.ts for the group-call gap).
  remoteUserId?: string;
  name: string;
  subtitle: string;
  initials: string;
  color: string;
  phone?: string;
  minimized: boolean;
  muted: boolean;
  cameraOn: boolean;
  sharing: boolean;
  notesOpen: boolean;
  startedAt: number;
  localStream?: MediaStream;
  remoteStream?: MediaStream;
  group?: { members: { name: string; initials: string; color: string; speaking?: boolean }[] };
};

export type IncomingCall = {
  kind: Exclude<CallKind, "inapp-video">;
  isVideo?: boolean;
  // Present for in-app calls (socket-signalled); absent for a phone call
  // arriving via the Twilio Voice SDK's own "incoming" event.
  callId?: string;
  fromUserId?: string;
  conversationId?: string;
  name: string;
  subtitle: string;
  initials: string;
  color: string;
};

// SearchOverlay's mock result data (layout/Header.tsx) — see that file's
// local SEARCH_RESULTS array.
export type SearchResult = {
  section: "messages" | "people" | "files";
  avatar?: string;
  color?: string;
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  subtitle: string;
};

export type NotificationItem = {
  type: "reply" | "message" | "mention" | "system";
  who: string;
  avatar: string;
  color: string;
  text: string;
  preview: string;
  source: string;
  time: string;
  unread: boolean;
};

export type TabMeta<T extends string> = {
  key: T;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
};

export type SectionMeta = {
  title: string;
  action: React.ComponentType<{ className?: string }> | null;
  actionLabel?: string;
  searchPlaceholder: string;
};

export type NavGroup = { group: string; items: string[] };

// Shapes of the Json? blobs on User.settings/notificationPrefs/privacy (see
// backend/src/modules/members/router.ts's settingsSchema/notificationPrefs
// Schema/privacySchema) — all-partial since the client only ever sends the
// keys it's changing and the blob is null until first saved.
export type UserSettings = {
  theme?: "light" | "dark" | "system";
  density?: "comfortable" | "compact";
  fontSize?: "small" | "medium" | "large";
  sendOnEnter?: boolean;
  showReadReceipts?: boolean;
  messageSound?: boolean;
  callRingtone?: boolean;
};

export type UserNotificationPrefs = {
  desktopEnabled?: boolean;
  emailEnabled?: boolean;
  smsEnabled?: boolean;
  emailFrequency?: "immediately" | "hourly" | "daily" | "never";
  inactivityThresholdMinutes?: number;
};

export type UserPrivacySettings = {
  profileVisibility?: "everyone" | "workspace" | "nobody";
  presenceVisibility?: "everyone" | "workspace" | "nobody";
  readReceiptsEnabled?: boolean;
};

export type CallSettingsBlob = {
  inAppCallsEnabled?: boolean;
  phoneCallsEnabled?: boolean;
  recordingEnabled?: boolean;
  groupCallsEnabled?: boolean;
};

/* ============ Component prop types ============ */

// layout/Rail
export type RailProps = {
  railMode: RailMode;
  activeTab: TabKey;
  peopleTab: PeopleTab;
  filesTab: FilesTab;
  sidebarOpen: boolean;
  onChatParent: () => void;
  onOpenChatTab: (t: TabKey) => void;
  onPeople: () => void;
  onPeopleTab: (t: PeopleTab) => void;
  onFiles: () => void;
  onFilesTab: (t: FilesTab) => void;
  onSettings: () => void;
  accountSwitcherOpen: boolean;
  setAccountSwitcherOpen: (v: boolean) => void;
};
export type SubGroupProps = { children: React.ReactNode };
export type SubIconProps = {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  active?: boolean;
  onClick?: () => void;
  badge?: number;
};
export type RailIconProps = {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  active?: boolean;
  onClick?: () => void;
};

// layout/Header
export type HeaderProps = {
  workspaceOpen: boolean;
  setWorkspaceOpen: (v: boolean | ((prev: boolean) => boolean)) => void;
  notifOpen: boolean;
  setNotifOpen: (v: boolean | ((prev: boolean) => boolean)) => void;
  onSearchOpen: () => void;
  profileOpen: boolean;
  setProfileOpen: (v: boolean) => void;
  onOpenProfileScreen: (screen: Exclude<ProfileScreenKey, null>) => void;
};
export type NotificationsPanelProps = { onClose: () => void };
export type SearchOverlayProps = { onClose: () => void };
export type SearchSectionProps = { label: string; children: React.ReactNode };
export type ResultRowProps = {
  avatar?: string;
  color?: string;
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  subtitle: string;
};

// layout/Sidebar (formerly ChatSidebar)
export type SidebarProps = {
  activeTab: TabKey;
  activeConvId: string;
  onSelect: (c: Conversation) => void;
  onCompose: () => void;
};

// layout/DetailPanel
export type DetailPanelProps = {
  onClose: () => void;
  conv: Conversation;
  channel: Channel;
};

// chat/MessageThread
export type MessageThreadProps = {
  isExternal: boolean;
  messages: Msg[];
  loading: boolean;
  hasMore: boolean;
  onLoadOlder: () => void;
  typingCount: number;
  onRetry: (messageId: string) => void;
  onCallBack: (callKind: MsgCallKind) => void;
};
export type DotProps = { delay?: number };

// chat/MessageBubble
export type MessageBubbleProps = {
  msg: Msg;
  showAuthor: boolean;
  onRetry?: (messageId: string) => void;
  onCallBack?: (callKind: MsgCallKind) => void;
};

// chat/Composer
export type ComposerProps = {
  draft: string;
  setDraft: (v: string) => void;
  composerChannel: Channel;
  setComposerChannel: (c: Channel) => void;
  effectiveConvChannel: Channel;
  isExternal: boolean;
  conv: Conversation;
  onSend: (text: string, mediaFile?: File) => void;
  onTyping: () => void;
};
export type CompBtnProps = {
  icon: React.ComponentType<{ className?: string }>;
  onClick?: () => void;
  active?: boolean;
};

// chat/ConversationHeader
export type ConversationHeaderProps = {
  conv: Conversation;
  effectiveConvChannel: Channel;
  isExternal: boolean;
  callPopoverOpen: boolean;
  setCallPopoverOpen: (v: boolean | ((prev: boolean) => boolean)) => void;
  onStartInAppCall: (conv: Conversation, callType: "audio" | "video") => void;
  onStartPhoneCall: (conv: Conversation) => void;
  onChannelChange: (c: Channel) => void;
  detailOpen: boolean;
  setDetailOpen: (v: boolean | ((prev: boolean) => boolean)) => void;
  presenceStatus?: PresenceStatus;
};
export type IconBtnProps = {
  icon: React.ComponentType<{ className?: string }>;
  onClick?: () => void;
  active?: boolean;
};

// chat/ChannelToggle
export type ChannelToggleProps = {
  value: Channel;
  onChange: (c: Channel) => void;
  disabledChannel?: Channel;
  size?: "sm" | "md";
};

// chat/ContextCard
export type ContextPillProps = { label: string; value: string };

// chat/NewConversationModal
export type NewConversationModalProps = { onClose: () => void };

// people/PeopleScreen
export type PeopleScreenProps = {
  tab: PeopleTab;
  setTab: (t: PeopleTab) => void;
  onStartInAppCall: (conv: Conversation, callType: "audio" | "video") => void;
  onStartPhoneCall: (conv: Conversation) => void;
};

// people/PeopleList
export type PeopleListProps = {
  tab: PeopleTab;
  selected: PersonRow | null;
  onSelect: (p: PersonRow) => void;
};
export type StatusTextProps = { status: PresenceStatus };

// people/PersonDetail (formerly PersonDetailPanel)
export type PersonDetailProps = {
  person: PersonRow;
  onClose: () => void;
  onStartInAppCall: (conv: Conversation, callType: "audio" | "video") => void;
  onStartPhoneCall: (conv: Conversation) => void;
};
export type FieldProps = { label: string; value: string };
export type ActionBtnProps = {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  primary?: boolean;
  onClick?: () => void;
};

// people/AddPersonModal
export type AddPersonModalProps = { open: boolean };
export type MenuItemProps = { icon: React.ComponentType<{ className?: string }>; label: string };

// files/FilesScreen
export type FilesScreenProps = { tab: FilesTab; setTab: (t: FilesTab) => void };

// files/FileList
export type FileListProps = {
  tab: FilesTab;
  view: "list" | "grid";
  selected: FileItem | null;
  onSelect: (f: FileItem) => void;
};

// files/FileDetail
export type FileDetailProps = { file: FileItem; onClose: () => void };

// files/FileIcon
export type FileIconProps = { kind: FileKind; large?: boolean };

// calls/CallTypePopover
export type CallTypePopoverProps = {
  conv: Conversation;
  onInAppCall: (callType: "audio" | "video") => void;
  onPhoneCall: () => void;
  onClose: () => void;
};

// calls/IncomingCallOverlay
export type IncomingCallOverlayProps = {
  call: IncomingCall;
  onAccept: () => void;
  onDecline: () => void;
  onQuickReply: () => void;
};

// calls/CallTimer
export type CallTimerProps = { startedAt: number };

// calls/ActiveCallOverlay
export type ActiveCallOverlayProps = {
  call: ActiveCall;
  onUpdate: (patch: Partial<ActiveCall>) => void;
  onToggleMute: () => void;
  onToggleCamera: () => void;
  onToggleShare: () => void;
  onEnd: () => void;
};

// calls/CallControls
export type CallControlsProps = {
  call: ActiveCall;
  onUpdate: (patch: Partial<ActiveCall>) => void;
  onToggleMute: () => void;
  onToggleCamera: () => void;
  onToggleShare: () => void;
  onEnd: () => void;
  variant: "full" | "minimized";
};
export type CallCtrlProps = {
  icon: React.ComponentType<{ className?: string }>;
  label?: string;
  active?: boolean;
  onClick?: () => void;
  small?: boolean;
};

// settings/*
export type SettingRowProps = { label: string; hint?: string; children: React.ReactNode };
export type TextFieldProps = { value: string };
export type SelectFieldProps = {
  value: string;
  options: string[];
  // Controlled mode (PersonalSettings/NotificationPrefs/SecurityPrivacy/
  // CallSettings): pass onChange to drive it from parent state instead of
  // the original uncontrolled defaultValue-only behavior used by the static
  // SmsSettings/DefaultsSettings panels.
  onChange?: (value: string) => void;
};

// profile/ProfileMenu
export type ProfileScreenKey = "profile" | "personal" | "notifications" | "security" | null;
export type ProfileMenuProps = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onOpenScreen: (screen: Exclude<ProfileScreenKey, null>) => void;
};
export type ProfileMenuItemProps = {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick?: () => void;
};

// profile/ProfileScreenOverlay
export type ProfileScreenOverlayProps = {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
};

// profile/MyProfile, PersonalSettings, NotificationPrefs, SecurityPrivacy
// take no props — each fetches members.me itself (see file-level comments).

// profile/ProfileFormControls (shared by the 4 profile screens above)
export type ProfileFormFieldProps = { label: string; error?: string; children: React.ReactNode };

// onboarding/OnboardingWizard
export type OnboardingStep = 1 | 2 | 3 | 4;
export type OnboardingWizardProps = { workspaceId: string; onComplete: () => void };
export type InviteRow = { email: string; name: string; role: WorkspaceRoleOption };
export type WorkspaceRoleOption = "ADMIN" | "AUTH_USER" | "MEMBER" | "EXTERNAL";

/* ============ Shared ui/ atom prop types ============ */

export type PresenceDotProps = { status: PresenceStatus; className?: string };
export type RoleBadgeProps = { role: string };
export type ToggleRowProps = {
  label: string;
  defaultOn?: boolean;
  // Controlled mode: pass both to drive the switch from parent state
  // (persisted screens like PersonalSettings/NotificationPrefs/CallSettings)
  // instead of ToggleRow's own uncontrolled `defaultOn` state (still used
  // as-is by the static SmsSettings/DefaultsSettings/RolesSettings panels).
  checked?: boolean;
  onChange?: (value: boolean) => void;
};

// ui/empty-state
export type EmptyStateProps = {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: { label: string; onClick: () => void };
  className?: string;
};

// ui/LoadingSkeleton
export type ConversationListSkeletonProps = { rows?: number };
export type MessageListSkeletonProps = { rows?: number };
export type TableRowSkeletonProps = { rows?: number; columns?: number };

// ui/ErrorBoundary
export type ErrorBoundaryProps = { children: React.ReactNode; fallback?: React.ReactNode };
