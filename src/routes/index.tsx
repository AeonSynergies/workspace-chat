import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { PanelLeftClose, PanelLeftOpen, PanelRight, PhoneIncoming } from "lucide-react";
import { Header, NotificationsPanel, SearchOverlay } from "@/components/layout/Header";
import { Rail } from "@/components/layout/Rail";
import { Sidebar } from "@/components/layout/Sidebar";
import { DetailPanel } from "@/components/layout/DetailPanel";
import { ConversationHeader } from "@/components/chat/ConversationHeader";
import { MessageThread } from "@/components/chat/MessageThread";
import { Composer } from "@/components/chat/Composer";
import { NewConversationModal } from "@/components/chat/NewConversationModal";
import { PeopleScreen } from "@/components/people/PeopleScreen";
import { FilesScreen } from "@/components/files/FilesScreen";
import { SettingsScreen } from "@/components/settings/SettingsScreen";
import { IncomingCallOverlay } from "@/components/calls/IncomingCallOverlay";
import { ActiveCallOverlay } from "@/components/calls/ActiveCallOverlay";
import { useMessages } from "@/hooks/useMessages";
import { useTyping } from "@/hooks/useTyping";
import { usePresence } from "@/hooks/usePresence";
import { useCall } from "@/hooks/useCall";
import { connectSocket, disconnectSocket } from "@/lib/socket";
import type { RailMode, TabKey, PeopleTab, FilesTab } from "@/types";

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
                  else startInAppCall(activeConv, callKind === "INAPP_VIDEO" ? "video" : "audio");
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

        {/* Notifications panel */}
        {notifOpen && <NotificationsPanel onClose={() => setNotifOpen(false)} />}
      </div>

      {/* Overlays */}
      {searchOpen && <SearchOverlay onClose={() => setSearchOpen(false)} />}
      {newConvOpen && <NewConversationModal onClose={() => setNewConvOpen(false)} />}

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
          className="fixed bottom-4 left-4 z-30 rounded-pill bg-card border shadow-md px-3 py-1.5 text-[11px] text-text-2 hover:text-text-1 flex items-center gap-1.5"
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
