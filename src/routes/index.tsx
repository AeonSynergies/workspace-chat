import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { PanelLeftClose, PanelLeftOpen, PanelRight, PhoneIncoming } from "lucide-react";
import { Header, NotificationsPanel, SearchOverlay } from "@/components/layout/Header";
import { Rail } from "@/components/layout/Rail";
import { Sidebar } from "@/components/layout/Sidebar";
import { DetailPanel } from "@/components/layout/DetailPanel";
import { BottomNav } from "@/components/layout/BottomNav";
import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { MobileSidebarSheet } from "@/components/layout/MobileSidebarSheet";
import { CHAT_SUB_TABS } from "@/components/layout/Rail.constants";
import { ConversationHeader } from "@/components/chat/ConversationHeader";
import { MessageThread } from "@/components/chat/MessageThread";
import { Composer } from "@/components/chat/Composer";
import { NewConversationModal } from "@/components/chat/NewConversationModal";
import { PeopleScreen } from "@/components/people/PeopleScreen";
import { FilesScreen } from "@/components/files/FilesScreen";
import { SettingsScreen } from "@/components/settings/SettingsScreen";
import { IncomingCallOverlay } from "@/components/calls/IncomingCallOverlay";
import { ActiveCallOverlay } from "@/components/calls/ActiveCallOverlay";
import { ProfileScreenOverlay } from "@/components/profile/ProfileScreenOverlay";
import { MyProfile } from "@/components/profile/MyProfile";
import { PersonalSettings } from "@/components/profile/PersonalSettings";
import { NotificationPrefs } from "@/components/profile/NotificationPrefs";
import { SecurityPrivacy } from "@/components/profile/SecurityPrivacy";
import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { useMessages } from "@/hooks/useMessages";
import { useTyping } from "@/hooks/useTyping";
import { usePresence } from "@/hooks/usePresence";
import { useCall } from "@/hooks/useCall";
import { useIsMobile } from "@/hooks/use-mobile";
import { useMobileNav } from "@/hooks/useMobileNav";
import { useUnreadCount } from "@/hooks/useUnreadCount";
import { connectSocket, disconnectSocket } from "@/lib/socket";
import { trpc, getSelf, listWorkspaces } from "@/lib/api";
import { applyTheme } from "@/lib/theme";
import type {
  RailMode,
  TabKey,
  PeopleTab,
  FilesTab,
  ProfileScreenKey,
  BottomNavTab,
  Conversation,
} from "@/types";

// Mobile chat screens (task item 3) - list -> conversation -> detail. See
// useMobileNav.ts for why this is a small in-memory back stack rather than
// nested TanStack Router routes: this file is a single flat "/" route with
// all state living here already, so a real nested-route rewrite would be a
// much bigger architectural change than this phase calls for.
type ChatMobileScreen = "list" | "conversation" | "detail";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Workspace — Multi-Channel Chat" },
      { name: "description", content: "Unified in-app messaging and SMS for modern teams." },
    ],
  }),
  component: WorkspaceApp,
});

function WorkspaceApp() {
  const [railMode, setRailMode] = useState<RailMode>("chat");
  const [activeTab, setActiveTab] = useState<TabKey>("dms");
  const [peopleTab, setPeopleTab] = useState<PeopleTab>("members");
  const [filesTab, setFilesTab] = useState<FilesTab>("all");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [detailOpen, setDetailOpen] = useState(true);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [accountSwitcherOpen, setAccountSwitcherOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [newConvOpen, setNewConvOpen] = useState(false);
  const [profileScreen, setProfileScreen] = useState<ProfileScreenKey>(null);

  // Mobile-only nav state (task items 2-4). isMobile mirrors the same
  // 768px breakpoint the rest of the app already checks CSS-side via `md:`,
  // just available as a JS branch for the structurally-different mobile
  // tree below.
  const isMobile = useIsMobile();
  const chatNav = useMobileNav<ChatMobileScreen>("list");
  const [sidebarSheetOpen, setSidebarSheetOpen] = useState(false);
  const unreadCount = useUnreadCount();

  // Onboarding gate (task 5): this app has no single "current workspace"
  // concept yet (no workspace switcher backed by real data — Header's
  // dropdown is still static WORKSPACES mock data), so as a documented
  // simplification we use the first workspace returned by workspace.list.
  // `onboardingCompleted === null` means "still loading" — the app shell
  // renders as normal in that window rather than blocking on it.
  const [onboardingWorkspaceId, setOnboardingWorkspaceId] = useState<string | null>(null);
  const [onboardingCompleted, setOnboardingCompleted] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    listWorkspaces()
      .then(async (workspaces) => {
        const id = workspaces[0]?.id;
        if (!id || cancelled) return;
        setOnboardingWorkspaceId(id);
        const status = await trpc.workspace.getOnboardingStatus.query({ workspaceId: id });
        if (!cancelled) setOnboardingCompleted(status.completed);
      })
      .catch((err) => {
        console.warn("Failed to load onboarding status:", err);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Applies the saved theme once on load (task: Personal Settings dark
  // mode) — PersonalSettings itself re-applies live on every change.
  useEffect(() => {
    getSelf()
      .then((self) => applyTheme(self.settings?.theme ?? "system"))
      .catch(() => applyTheme("system"));
  }, []);

  const {
    activeConvId,
    activeConv,
    isExternal,
    setConvChannel,
    composerChannel,
    setComposerChannel,
    effectiveConvChannel,
    draft,
    setDraft,
    selectConversation,
    messages,
    loading,
    hasMore,
    loadOlderMessages,
    sendMessage,
    reactToMessage,
    deleteMessageLocally,
    retrySMS,
  } = useMessages();

  const { typingUserIds, notifyTyping } = useTyping(activeConvId);
  const { statusFor } = usePresence();

  // Connects once for the lifetime of the app shell; each hook above
  // (useMessages, usePresence, useTyping) grabs the same socket instance via
  // getSocket() rather than opening its own connection.
  useEffect(() => {
    connectSocket();
    return () => disconnectSocket();
  }, []);

  const {
    callPopoverOpen,
    setCallPopoverOpen,
    activeCall,
    incomingCall,
    setIncomingCall,
    startInAppCall,
    startPhoneCall,
    acceptCall,
    declineCall,
    endCall,
    updateActiveCall,
    toggleMute,
    toggleCamera,
    startScreenShare,
    stopScreenShare,
  } = useCall();

  // ⌘K
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === "Escape") {
        setSearchOpen(false);
        setNotifOpen(false);
        setNewConvOpen(false);
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const openChatTab = (tab: TabKey) => {
    setRailMode("chat");
    setActiveTab(tab);
    setSidebarOpen(true);
  };

  // Selecting a conversation on mobile, whether from the full-screen list
  // (Screen 1) or from the quick-switch bottom sheet (task item 4) - both
  // want to land on a stack of exactly [list, conversation] so the header's
  // back arrow always returns to the list.
  const openConversationMobile = (c: Conversation) => {
    selectConversation(c);
    setSidebarSheetOpen(false);
    chatNav.reset("list");
    chatNav.push("conversation");
  };

  // BottomNav (task item 2): switches railMode for people/files, opens the
  // conversation-list bottom sheet (item 4) if already on chat, and opens
  // the My Profile overlay for "account" - see BottomNav.tsx's comment on
  // why that's a better mobile destination than Rail's account-switcher
  // popover.
  const handleBottomNavSelect = (tab: BottomNavTab) => {
    if (tab === "account") {
      setProfileScreen("profile");
      return;
    }
    if (tab === "chat" && railMode === "chat") {
      setSidebarSheetOpen(true);
      return;
    }
    setRailMode(tab);
    if (tab === "chat") chatNav.reset("list");
  };
  const bottomNavActive: BottomNavTab =
    profileScreen === "profile"
      ? "account"
      : railMode === "people"
        ? "people"
        : railMode === "files"
          ? "files"
          : "chat";

  if (onboardingWorkspaceId && onboardingCompleted === false) {
    return (
      <OnboardingWizard
        workspaceId={onboardingWorkspaceId}
        onComplete={() => setOnboardingCompleted(true)}
      />
    );
  }

  return (
    <div className="flex h-screen w-full flex-col bg-surface text-text-1 font-sans">
      <Header
        workspaceOpen={workspaceOpen}
        setWorkspaceOpen={setWorkspaceOpen}
        notifOpen={notifOpen}
        setNotifOpen={setNotifOpen}
        onSearchOpen={() => setSearchOpen(true)}
        profileOpen={profileOpen}
        setProfileOpen={setProfileOpen}
        onOpenProfileScreen={setProfileScreen}
      />

      <div className="flex flex-1 min-h-0 relative">
        {/* Rail */}
        <Rail
          railMode={railMode}
          activeTab={activeTab}
          peopleTab={peopleTab}
          filesTab={filesTab}
          sidebarOpen={sidebarOpen}
          onChatParent={() => {
            setRailMode("chat");
            setSidebarOpen(true);
          }}
          onOpenChatTab={openChatTab}
          onPeople={() => {
            setRailMode("people");
          }}
          onPeopleTab={(t) => {
            setRailMode("people");
            setPeopleTab(t);
          }}
          onFiles={() => {
            setRailMode("files");
          }}
          onFilesTab={(t) => {
            setRailMode("files");
            setFilesTab(t);
          }}
          onSettings={() => {
            setRailMode("settings");
          }}
          accountSwitcherOpen={accountSwitcherOpen}
          setAccountSwitcherOpen={setAccountSwitcherOpen}
        />

        {/* Mobile: each section is a full-screen back-stack (task item 3),
            rendered instead of the desktop split-pane layout below. Desktop
            (isMobile === false) renders exactly what shipped before this
            phase, unchanged. */}
        {isMobile ? (
          <div
            className="flex-1 flex flex-col min-h-0"
            style={{ paddingBottom: "calc(56px + env(safe-area-inset-bottom))" }}
          >
            {railMode === "people" && (
              <PeopleScreen
                tab={peopleTab}
                setTab={setPeopleTab}
                onStartInAppCall={startInAppCall}
                onStartPhoneCall={startPhoneCall}
              />
            )}
            {railMode === "files" && <FilesScreen tab={filesTab} setTab={setFilesTab} />}
            {railMode === "settings" && <SettingsScreen />}

            {railMode === "chat" && chatNav.current === "list" && (
              <div className="flex-1 flex flex-col min-h-0 bg-surface">
                <MobileTabBar tabs={CHAT_SUB_TABS} active={activeTab} onChange={setActiveTab} />
                <Sidebar
                  activeTab={activeTab}
                  activeConvId={activeConvId}
                  onSelect={openConversationMobile}
                  onCompose={() => setNewConvOpen(true)}
                />
              </div>
            )}

            {railMode === "chat" && chatNav.current === "conversation" && (
              <div className="flex-1 flex flex-col min-h-0 bg-card">
                <ConversationHeader
                  conv={activeConv}
                  effectiveConvChannel={effectiveConvChannel}
                  isExternal={isExternal}
                  callPopoverOpen={callPopoverOpen}
                  setCallPopoverOpen={setCallPopoverOpen}
                  onStartInAppCall={startInAppCall}
                  onStartPhoneCall={startPhoneCall}
                  onChannelChange={(c) => {
                    setConvChannel(c);
                    setComposerChannel(c);
                  }}
                  detailOpen={detailOpen}
                  setDetailOpen={setDetailOpen}
                  presenceStatus={statusFor(activeConvId)}
                  onBack={() => chatNav.pop()}
                  onOpenDetail={() => chatNav.push("detail")}
                />

                <MessageThread
                  isExternal={isExternal}
                  messages={messages}
                  loading={loading}
                  hasMore={hasMore}
                  onLoadOlder={loadOlderMessages}
                  typingCount={typingUserIds.length}
                  onRetry={retrySMS}
                  onCallBack={(callKind) => {
                    if (callKind === "PHONE") startPhoneCall(activeConv);
                    else startInAppCall(activeConv, callKind === "INAPP_VIDEO" ? "video" : "audio");
                  }}
                  onReact={(messageId, emoji) => reactToMessage(messageId, emoji)}
                  onReply={(msg) =>
                    setDraft(
                      `Replying to "${msg.text.slice(0, 40)}${msg.text.length > 40 ? "…" : ""}": `,
                    )
                  }
                  onDelete={deleteMessageLocally}
                />

                <Composer
                  onSend={sendMessage}
                  onTyping={notifyTyping}
                  draft={draft}
                  setDraft={setDraft}
                  composerChannel={composerChannel}
                  setComposerChannel={setComposerChannel}
                  effectiveConvChannel={effectiveConvChannel}
                  isExternal={isExternal}
                  conv={activeConv}
                />
              </div>
            )}

            {railMode === "chat" && chatNav.current === "detail" && (
              <DetailPanel
                onClose={() => chatNav.pop()}
                onBack={() => chatNav.pop()}
                conv={activeConv}
                channel={effectiveConvChannel}
              />
            )}
          </div>
        ) : (
          <>
            {/* Full-screen routes */}
            {railMode === "people" && (
              <PeopleScreen
                tab={peopleTab}
                setTab={setPeopleTab}
                onStartInAppCall={startInAppCall}
                onStartPhoneCall={startPhoneCall}
              />
            )}
            {railMode === "files" && <FilesScreen tab={filesTab} setTab={setFilesTab} />}
            {railMode === "settings" && <SettingsScreen />}

            {/* Chat layout */}
            {railMode === "chat" && (
              <>
                {sidebarOpen ? (
                  <aside className="w-[230px] shrink-0 bg-surface border-r flex flex-col min-h-0">
                    <Sidebar
                      activeTab={activeTab}
                      activeConvId={activeConvId}
                      onSelect={selectConversation}
                      onCompose={() => setNewConvOpen(true)}
                    />
                    <button
                      onClick={() => setSidebarOpen(false)}
                      className="border-t bg-card px-3 py-1.5 text-[11px] text-text-3 hover:text-text-1 flex items-center justify-center gap-1"
                    >
                      <PanelLeftClose className="h-3.5 w-3.5" /> Collapse
                    </button>
                  </aside>
                ) : (
                  <button
                    onClick={() => setSidebarOpen(true)}
                    className="w-6 bg-surface border-r flex items-center justify-center text-text-3 hover:text-primary hover:bg-card"
                    title="Expand sidebar"
                  >
                    <PanelLeftOpen className="h-4 w-4" />
                  </button>
                )}

                <main className="flex-1 flex flex-col min-w-0 bg-card">
                  <ConversationHeader
                    conv={activeConv}
                    effectiveConvChannel={effectiveConvChannel}
                    isExternal={isExternal}
                    callPopoverOpen={callPopoverOpen}
                    setCallPopoverOpen={setCallPopoverOpen}
                    onStartInAppCall={startInAppCall}
                    onStartPhoneCall={startPhoneCall}
                    onChannelChange={(c) => {
                      setConvChannel(c);
                      setComposerChannel(c);
                    }}
                    detailOpen={detailOpen}
                    setDetailOpen={setDetailOpen}
                    presenceStatus={statusFor(activeConvId)}
                  />

                  <MessageThread
                    isExternal={isExternal}
                    messages={messages}
                    loading={loading}
                    hasMore={hasMore}
                    onLoadOlder={loadOlderMessages}
                    typingCount={typingUserIds.length}
                    onRetry={retrySMS}
                    onCallBack={(callKind) => {
                      if (callKind === "PHONE") startPhoneCall(activeConv);
                      else
                        startInAppCall(activeConv, callKind === "INAPP_VIDEO" ? "video" : "audio");
                    }}
                  />

                  <Composer
                    onSend={sendMessage}
                    onTyping={notifyTyping}
                    draft={draft}
                    setDraft={setDraft}
                    composerChannel={composerChannel}
                    setComposerChannel={setComposerChannel}
                    effectiveConvChannel={effectiveConvChannel}
                    isExternal={isExternal}
                    conv={activeConv}
                  />
                </main>

                {detailOpen ? (
                  <DetailPanel
                    onClose={() => setDetailOpen(false)}
                    conv={activeConv}
                    channel={effectiveConvChannel}
                  />
                ) : (
                  <button
                    onClick={() => setDetailOpen(true)}
                    className="w-6 border-l bg-surface flex items-center justify-center text-text-3 hover:text-primary hover:bg-card"
                    title="Expand details"
                  >
                    <PanelRight className="h-4 w-4" />
                  </button>
                )}
              </>
            )}
          </>
        )}

        {/* Notifications panel */}
        {notifOpen && <NotificationsPanel onClose={() => setNotifOpen(false)} />}
      </div>

      {/* Mobile bottom nav + conversation-list quick-switch sheet (task
          items 2 & 4) - both self-hide on desktop (BottomNav via its own
          md:hidden; the sheet is simply never opened there since
          sidebarSheetOpen only gets set from handleBottomNavSelect's mobile
          path... but is still safe to render unconditionally). */}
      <BottomNav
        active={bottomNavActive}
        unreadCount={unreadCount}
        onSelect={handleBottomNavSelect}
      />
      <MobileSidebarSheet
        open={sidebarSheetOpen}
        onOpenChange={setSidebarSheetOpen}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        activeConvId={activeConvId}
        onSelect={openConversationMobile}
        onCompose={() => {
          setSidebarSheetOpen(false);
          setNewConvOpen(true);
        }}
      />

      {/* Overlays */}
      {searchOpen && <SearchOverlay onClose={() => setSearchOpen(false)} />}
      {newConvOpen && <NewConversationModal onClose={() => setNewConvOpen(false)} />}

      {/* Profile screens (task 9) — opened from ProfileMenu via Header's
          onOpenProfileScreen, each wrapped so one screen's error can't take
          down the whole app shell. */}
      {profileScreen === "profile" && (
        <ProfileScreenOverlay title="My Profile" onClose={() => setProfileScreen(null)}>
          <ErrorBoundary>
            <MyProfile />
          </ErrorBoundary>
        </ProfileScreenOverlay>
      )}
      {profileScreen === "personal" && (
        <ProfileScreenOverlay title="Personal Settings" onClose={() => setProfileScreen(null)}>
          <ErrorBoundary>
            <PersonalSettings />
          </ErrorBoundary>
        </ProfileScreenOverlay>
      )}
      {profileScreen === "notifications" && (
        <ProfileScreenOverlay
          title="Notification Preferences"
          onClose={() => setProfileScreen(null)}
        >
          <ErrorBoundary>
            <NotificationPrefs />
          </ErrorBoundary>
        </ProfileScreenOverlay>
      )}
      {profileScreen === "security" && (
        <ProfileScreenOverlay title="Security & Privacy" onClose={() => setProfileScreen(null)}>
          <ErrorBoundary>
            <SecurityPrivacy />
          </ErrorBoundary>
        </ProfileScreenOverlay>
      )}

      {/* Demo: trigger incoming call */}
      {!activeCall && !incomingCall && (
        <button
          onClick={() =>
            setIncomingCall({
              kind: "phone",
              name: "Carlos Rivera",
              subtitle: "Candidate · ATS",
              initials: "CR",
              color: "#0F8A78",
            })
          }
          className="fixed left-4 z-30 rounded-pill bg-card border shadow-md px-3 py-1.5 text-[11px] text-text-2 hover:text-text-1 flex items-center gap-1.5 bottom-[calc(56px+env(safe-area-inset-bottom)+8px)] md:bottom-4"
        >
          <PhoneIncoming className="h-3.5 w-3.5" /> Simulate incoming call
        </button>
      )}

      {incomingCall && (
        <IncomingCallOverlay
          call={incomingCall}
          onDecline={() => declineCall(incomingCall.callId ?? "")}
          onAccept={() => acceptCall(incomingCall.callId ?? "")}
          onQuickReply={() => {
            declineCall(incomingCall.callId ?? "");
            setDraft("Can't talk now, I'll call back");
          }}
        />
      )}

      {activeCall && (
        <ActiveCallOverlay
          call={activeCall}
          onUpdate={updateActiveCall}
          onToggleMute={toggleMute}
          onToggleCamera={toggleCamera}
          onToggleShare={() => (activeCall.sharing ? stopScreenShare() : startScreenShare())}
          onEnd={endCall}
        />
      )}
    </div>
  );
}
