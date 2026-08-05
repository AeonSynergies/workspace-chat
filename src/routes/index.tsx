import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo, useRef, useEffect } from "react";
import {
  Search,
  Bell,
  ChevronDown,
  Plus,
  Check,
  MessageCircle,
  Users,
  Megaphone,
  UserCircle2,
  Smartphone,
  MessageSquare,
  MoreVertical,
  PanelRight,
  Bold,
  Italic,
  Paperclip,
  Smile,
  AtSign,
  ArrowUp,
  CheckCheck,
  UserPlus,
  Info,
  PanelLeftClose,
  PanelLeftOpen,
  Hash,
  Briefcase,
  Phone,
  X,
  Files as FilesIcon,
  FileText,
  Image as ImageIcon,
  FileSpreadsheet,
  UserCog,
  BellRing,
  Settings as SettingsIcon,
  ShieldCheck,
  LogOut,
  Send,
  ArrowLeftRight,
  Pencil,
  Filter,
  LayoutGrid,
  List as ListIcon,
  Upload,
  Download,
  UserCheck,
  BookUser,
  Mail,
  ChevronRight,
  Sliders,
  FileArchive,
  Clock,
  AtSign as AtIcon,
  Plug,
  Video,
  Mic,
  MicOff,
  VideoOff,
  ScreenShare,
  PhoneOff,
  PhoneIncoming,
  PhoneMissed,
  Minimize2,
  Maximize2,
  StickyNote,
  Grid3x3,
  PhoneCall,
} from "lucide-react";

type CallKind = "inapp-audio" | "inapp-video" | "phone";
type ActiveCall = {
  kind: CallKind;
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
  group?: { members: { name: string; initials: string; color: string; speaking?: boolean }[] };
};
type IncomingCall = {
  kind: Exclude<CallKind, "inapp-video">;
  isVideo?: boolean;
  name: string;
  subtitle: string;
  initials: string;
  color: string;
};

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Workspace — Multi-Channel Chat" },
      { name: "description", content: "Unified in-app messaging and SMS for modern teams." },
    ],
  }),
  component: WorkspaceApp,
});

type Channel = "inapp" | "sms";
type TabKey = "dms" | "groups" | "broadcast" | "people";
type RailMode = "chat" | "people" | "files" | "settings";
type PeopleTab = "members" | "guests" | "contacts";
type FilesTab = "all" | "images" | "docs" | "other";

type Conversation = {
  id: string;
  name: string;
  preview: string;
  time: string;
  unread?: number;
  presence?: "online" | "away" | "offline";
  defaultChannel: Channel;
  type: "person" | "group" | "broadcast" | "external";
  initials: string;
  color: string;
  subtitle: string;
  external?: boolean;
};

const CONVERSATIONS: Record<TabKey, { label: string; items: Conversation[] }[]> = {
  dms: [
    {
      label: "Recent",
      items: [
        {
          id: "1",
          name: "Maya Chen",
          preview: "Sounds good — let's sync after standup",
          time: "9:42",
          unread: 2,
          presence: "online",
          defaultChannel: "inapp",
          type: "person",
          initials: "MC",
          color: "#1558D0",
          subtitle: "Online · Designer · Workspace",
        },
        {
          id: "2",
          name: "Jordan Pierce",
          preview: "Driver confirmed pickup at 2pm",
          time: "9:18",
          presence: "away",
          defaultChannel: "sms",
          type: "person",
          initials: "JP",
          color: "#0F8A78",
          subtitle: "Away · Dispatcher · Dispatch",
          external: false,
        },
        {
          id: "3",
          name: "Priya Raman",
          preview: "Just sent the contract over",
          time: "8:50",
          presence: "online",
          defaultChannel: "inapp",
          type: "person",
          initials: "PR",
          color: "#7C3AED",
          subtitle: "Online · AE · CRM",
        },
        {
          id: "4",
          name: "Leo Martins",
          preview: "Thanks! Will reply tonight.",
          time: "Yest",
          presence: "offline",
          defaultChannel: "sms",
          type: "external",
          initials: "LM",
          color: "#D97706",
          subtitle: "External · Candidate · ATS",
          external: true,
        },
      ],
    },
    {
      label: "External",
      items: [
        {
          id: "5",
          name: "Sara Whitman",
          preview: "Got it, talk soon",
          time: "Mon",
          presence: "offline",
          defaultChannel: "sms",
          type: "external",
          initials: "SW",
          color: "#DC2626",
          subtitle: "External · Candidate",
          external: true,
        },
      ],
    },
  ],
  groups: [
    {
      label: "Channels",
      items: [
        {
          id: "g1",
          name: "Design Crit",
          preview: "Maya: pushed v3 of the flow",
          time: "9:30",
          unread: 5,
          defaultChannel: "inapp",
          type: "group",
          initials: "DC",
          color: "#1558D0",
          subtitle: "12 members · Design",
        },
        {
          id: "g2",
          name: "Dispatch Ops",
          preview: "Jordan: ETA updated",
          time: "9:01",
          defaultChannel: "inapp",
          type: "group",
          initials: "DO",
          color: "#0F8A78",
          subtitle: "8 members · Operations",
        },
        {
          id: "g3",
          name: "Hiring — Eng",
          preview: "Priya: scheduling round 2",
          time: "Yest",
          defaultChannel: "inapp",
          type: "group",
          initials: "HE",
          color: "#7C3AED",
          subtitle: "6 members · ATS",
        },
      ],
    },
  ],
  broadcast: [
    {
      label: "Announcements",
      items: [
        {
          id: "b1",
          name: "All Hands",
          preview: "Admin: Q4 update posted",
          time: "Tue",
          defaultChannel: "inapp",
          type: "broadcast",
          initials: "AH",
          color: "#1558D0",
          subtitle: "Admin only · 142 members",
        },
        {
          id: "b2",
          name: "Driver Blast",
          preview: "Route changes for tomorrow",
          time: "Mon",
          defaultChannel: "sms",
          type: "broadcast",
          initials: "DB",
          color: "#0F8A78",
          subtitle: "SMS blast · 38 drivers",
        },
      ],
    },
  ],
  people: [
    {
      label: "Workspace members",
      items: [
        {
          id: "c1",
          name: "Maya Chen",
          preview: "maya@workspace.com",
          time: "",
          presence: "online",
          defaultChannel: "inapp",
          type: "person",
          initials: "MC",
          color: "#1558D0",
          subtitle: "Designer",
        },
        {
          id: "c3",
          name: "Priya Raman",
          preview: "priya@workspace.com",
          time: "",
          presence: "online",
          defaultChannel: "inapp",
          type: "person",
          initials: "PR",
          color: "#7C3AED",
          subtitle: "Account Executive",
        },
        {
          id: "c4",
          name: "Jordan Pierce",
          preview: "jordan@workspace.com",
          time: "",
          presence: "away",
          defaultChannel: "inapp",
          type: "person",
          initials: "JP",
          color: "#0F8A78",
          subtitle: "Dispatcher",
        },
      ],
    },
  ],
};

type Msg = {
  id: string;
  from: "me" | "them";
  author?: string;
  text: string;
  time: string;
  channel: Channel;
  status?: "sent" | "delivered" | "read";
  reactions?: { emoji: string; count: number }[];
  replies?: { count: number; names: string };
  divider?: { channel: Channel; time: string };
};

const THREAD: Msg[] = [
  {
    id: "m1",
    from: "them",
    author: "Maya Chen",
    text: "Hey! Did you get a chance to look at the new onboarding flow?",
    time: "9:12 AM",
    channel: "inapp",
  },
  {
    id: "m2",
    from: "them",
    text: "I left a few comments in Figma but happy to walk through it live.",
    time: "9:12 AM",
    channel: "inapp",
  },
  {
    id: "m3",
    from: "me",
    text: "Yes — looks great overall. The empty state is so much cleaner now.",
    time: "9:14 AM",
    channel: "inapp",
    status: "read",
    reactions: [
      { emoji: "🔥", count: 2 },
      { emoji: "👏", count: 1 },
    ],
  },
  {
    id: "m4",
    from: "me",
    text: "One nit: the channel toggle could use a tooltip explaining the SMS option.",
    time: "9:14 AM",
    channel: "inapp",
    status: "read",
    replies: { count: 3, names: "Priya, Jordan +1" },
  },
  {
    id: "div1",
    from: "them",
    text: "",
    time: "",
    channel: "sms",
    divider: { channel: "sms", time: "10:15 AM" },
  },
  {
    id: "m5",
    from: "them",
    author: "Maya Chen",
    text: "Stepping out — texting from my phone. Did the driver confirm pickup?",
    time: "10:15 AM",
    channel: "sms",
  },
  {
    id: "m6",
    from: "me",
    text: "Yep, confirmed for 2pm. I'll loop Jordan in.",
    time: "10:17 AM",
    channel: "sms",
    status: "delivered",
  },
];

const ACCOUNTS = [
  {
    id: "a1",
    name: "Alex Kim",
    email: "alex@acmecorp.com",
    presence: "online" as const,
    active: true,
    color: "#1558D0",
    initials: "AK",
  },
  {
    id: "a2",
    name: "James Wilson",
    email: "james@crmapp.com",
    presence: "away" as const,
    active: false,
    color: "#7C3AED",
    initials: "JW",
  },
  {
    id: "a3",
    name: "Sarah Adams",
    email: "sarah@ats.io",
    presence: "offline" as const,
    active: false,
    color: "#0F8A78",
    initials: "SA",
  },
];

function WorkspaceApp() {
  const [railMode, setRailMode] = useState<RailMode>("chat");
  const [activeTab, setActiveTab] = useState<TabKey>("dms");
  const [peopleTab, setPeopleTab] = useState<PeopleTab>("members");
  const [filesTab, setFilesTab] = useState<FilesTab>("all");
  const [activeConvId, setActiveConvId] = useState("1");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [detailOpen, setDetailOpen] = useState(true);
  const [convChannel, setConvChannel] = useState<Channel>("inapp");
  const [composerChannel, setComposerChannel] = useState<Channel>("inapp");
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [accountSwitcherOpen, setAccountSwitcherOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [newConvOpen, setNewConvOpen] = useState(false);
  const [callPopoverOpen, setCallPopoverOpen] = useState(false);
  const [activeCall, setActiveCall] = useState<ActiveCall | null>(null);
  const [incomingCall, setIncomingCall] = useState<IncomingCall | null>(null);

  const startCall = (kind: CallKind, conv: Conversation) => {
    setCallPopoverOpen(false);
    setActiveCall({
      kind,
      name: conv.name,
      subtitle: conv.subtitle,
      initials: conv.initials,
      color: conv.color,
      phone: "+1 555 234 5678",
      minimized: false,
      muted: false,
      cameraOn: kind === "inapp-video",
      sharing: false,
      notesOpen: false,
      startedAt: Date.now(),
      group:
        conv.type === "group"
          ? {
              members: [
                { name: "Mike T.", initials: "MT", color: "#1558D0", speaking: true },
                { name: "Dan K.", initials: "DK", color: "#0F8A78" },
                { name: "You", initials: "AK", color: "#7C3AED" },
              ],
            }
          : undefined,
    });
  };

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

  const activeConv = useMemo(() => {
    for (const tab of Object.values(CONVERSATIONS))
      for (const sect of tab) {
        const f = sect.items.find((c) => c.id === activeConvId);
        if (f) return f;
      }
    return CONVERSATIONS.dms[0].items[0];
  }, [activeConvId]);

  const isExternal = activeConv.external;
  const effectiveConvChannel: Channel = isExternal ? "sms" : convChannel;

  const openChatTab = (tab: TabKey) => {
    setRailMode("chat");
    setActiveTab(tab);
    setSidebarOpen(true);
  };

  return (
    <div className="flex h-screen w-full flex-col bg-surface text-text-1 font-sans">
      {/* App Header */}
      <header className="flex h-12 shrink-0 items-center bg-navy text-navy-foreground px-3 gap-3">
        <div className="flex items-center gap-2 shrink-0">
          <div className="grid h-7 w-7 place-items-center rounded-md bg-primary text-primary-foreground font-semibold text-sm">
            W
          </div>
          <div className="relative">
            <button
              onClick={() => setWorkspaceOpen((v) => !v)}
              className="flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium hover:bg-navy-hover transition"
            >
              Acme HQ
              <ChevronDown className="h-3.5 w-3.5 opacity-70" />
            </button>
            {workspaceOpen && (
              <div className="absolute left-0 top-full mt-1 w-72 rounded-lg bg-card text-text-1 shadow-lg border z-50 overflow-hidden">
                <div className="px-3 py-2 text-[11px] font-medium text-text-3 uppercase tracking-wide">
                  My workspaces
                </div>
                {[
                  {
                    name: "Acme HQ",
                    members: 142,
                    unread: 0,
                    active: true,
                    color: "#1558D0",
                    initials: "AH",
                  },
                  {
                    name: "Fleet Co",
                    members: 38,
                    unread: 3,
                    active: false,
                    color: "#0F8A78",
                    initials: "FC",
                  },
                  {
                    name: "Dispatch HQ",
                    members: 21,
                    unread: 0,
                    active: false,
                    color: "#D97706",
                    initials: "DH",
                  },
                ].map((w) => (
                  <button
                    key={w.name}
                    className="flex w-full items-center gap-3 px-3 py-2 hover:bg-surface text-left"
                  >
                    <div
                      className="grid h-8 w-8 place-items-center rounded-md text-white text-xs font-semibold shrink-0"
                      style={{ backgroundColor: w.color }}
                    >
                      {w.initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-medium truncate">{w.name}</div>
                      <div className="text-[11px] text-text-3">{w.members} members</div>
                    </div>
                    {w.unread > 0 && (
                      <span className="rounded-pill bg-error text-white text-[10px] font-medium px-1.5 py-0.5">
                        {w.unread}
                      </span>
                    )}
                    {w.active && <Check className="h-4 w-4 text-primary" />}
                  </button>
                ))}
                <div className="border-t">
                  <button className="flex w-full items-center gap-2 px-3 py-2.5 text-[13px] font-medium text-primary hover:bg-surface">
                    <Plus className="h-4 w-4" /> Create workspace
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 flex justify-center px-4 min-w-0">
          <button
            onClick={() => setSearchOpen(true)}
            className="flex w-full max-w-xl items-center gap-2 rounded-pill bg-white/10 hover:bg-white/15 transition px-3 py-1.5 text-sm text-left"
          >
            <Search className="h-4 w-4 opacity-70 shrink-0" />
            <span className="flex-1 text-white/55 truncate">Search messages, people, files...</span>
            <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded border border-white/20 px-1.5 py-0.5 text-[10px] text-white/70 font-medium">
              ⌘K
            </kbd>
          </button>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => setNotifOpen((v) => !v)}
            className={`relative grid h-8 w-8 place-items-center rounded-md transition ${notifOpen ? "bg-navy-hover text-white" : "text-white/75 hover:bg-navy-hover hover:text-white"}`}
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-error ring-2 ring-navy" />
          </button>
          <ProfileMenu open={profileOpen} onOpenChange={setProfileOpen} />
        </div>
      </header>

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
        {railMode === "people" && <PeopleScreen tab={peopleTab} setTab={setPeopleTab} />}
        {railMode === "files" && <FilesScreen tab={filesTab} setTab={setFilesTab} />}
        {railMode === "settings" && <SettingsScreen />}

        {/* Chat layout */}
        {railMode === "chat" && (
          <>
            {sidebarOpen ? (
              <aside className="w-[230px] shrink-0 bg-surface border-r flex flex-col min-h-0">
                <ChatSidebar
                  activeTab={activeTab}
                  activeConvId={activeConvId}
                  onSelect={(c) => {
                    setActiveConvId(c.id);
                    setConvChannel(c.defaultChannel);
                    setComposerChannel(c.defaultChannel);
                  }}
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
              <div className="flex h-[50px] shrink-0 items-center gap-3 border-b px-4">
                <div className="relative shrink-0">
                  <div
                    className={`grid h-9 w-9 place-items-center text-white text-xs font-semibold ${activeConv.type === "person" || activeConv.type === "external" ? "rounded-full" : "rounded-md"}`}
                    style={{ backgroundColor: activeConv.color }}
                  >
                    {activeConv.type === "broadcast" ? (
                      <Megaphone className="h-4 w-4" />
                    ) : (
                      activeConv.initials
                    )}
                  </div>
                  {activeConv.presence && (
                    <PresenceDot
                      status={activeConv.presence}
                      className="absolute -bottom-0.5 -right-0.5 ring-2 ring-card"
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[15px] font-semibold truncate">{activeConv.name}</span>
                    {activeConv.external && (
                      <span className="rounded-pill bg-[#FFF3E0] text-[#E65100] text-[10px] font-semibold px-1.5 py-0.5">
                        External
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-text-3 truncate">{activeConv.subtitle}</div>
                </div>

                <div className="relative">
                  <IconBtn
                    icon={Phone}
                    onClick={() => setCallPopoverOpen((v) => !v)}
                    active={callPopoverOpen}
                  />
                  {callPopoverOpen && (
                    <CallTypePopover
                      conv={activeConv}
                      onPick={(k) => startCall(k, activeConv)}
                      onClose={() => setCallPopoverOpen(false)}
                    />
                  )}
                </div>
                <IconBtn icon={Video} onClick={() => startCall("inapp-video", activeConv)} />
                <ChannelToggle
                  value={effectiveConvChannel}
                  onChange={(c) => {
                    setConvChannel(c);
                    setComposerChannel(c);
                  }}
                  disabledChannel={isExternal ? "inapp" : undefined}
                  size="md"
                />
                <IconBtn icon={Search} />
                <IconBtn icon={MoreVertical} />
                <IconBtn
                  icon={PanelRight}
                  onClick={() => setDetailOpen((v) => !v)}
                  active={detailOpen}
                />
              </div>

              <div className="flex-1 overflow-y-auto bg-surface px-4 py-4 space-y-2">
                <div className="rounded-lg bg-card border p-3 flex items-start gap-3 max-w-2xl mx-auto">
                  <div className="grid h-9 w-9 place-items-center rounded-md bg-primary-soft text-primary shrink-0">
                    <Briefcase className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-medium">Acme Corp · Series B Renewal</div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      <ContextPill label="Stage" value="Negotiation" />
                      <ContextPill label="Value" value="$48k ARR" />
                      <ContextPill label="Owner" value="Priya R." />
                    </div>
                  </div>
                  <a
                    href="#"
                    className="text-[12px] font-medium text-primary shrink-0 hover:underline"
                  >
                    View in CRM →
                  </a>
                </div>

                {isExternal && (
                  <div className="rounded-md border bg-[#FFF8E6] border-[#F3D996] px-3 py-2 flex items-start gap-2 max-w-2xl mx-auto">
                    <Info className="h-4 w-4 text-warning shrink-0 mt-0.5" />
                    <div className="flex-1 text-[12px] text-text-2">
                      External contact — SMS only.{" "}
                      <button className="font-medium text-primary hover:underline">
                        Send workspace invite
                      </button>
                    </div>
                  </div>
                )}

                <div className="max-w-2xl mx-auto space-y-1">
                  {THREAD.map((m, i) => {
                    if (m.divider) {
                      const teal = m.divider.channel === "sms";
                      return (
                        <div key={m.id} className="flex items-center justify-center py-3">
                          <div
                            className={`rounded-pill px-3 py-1 text-[11px] font-medium ${teal ? "bg-secondary-soft text-secondary" : "bg-primary-soft text-primary"}`}
                          >
                            — Switched to {teal ? "SMS" : "In-App"} · {m.divider.time} —
                          </div>
                        </div>
                      );
                    }
                    const prev = THREAD[i - 1];
                    const showAuthor =
                      m.from === "them" && (!prev || prev.from !== "them" || !!prev.divider);
                    return <Bubble key={m.id} msg={m} showAuthor={showAuthor} />;
                  })}

                  <div className="flex items-center gap-2 pt-2 pl-2">
                    <div className="grid h-6 w-6 place-items-center rounded-full bg-[#1558D0] text-white text-[10px] font-semibold">
                      MC
                    </div>
                    <div className="flex items-center gap-1.5 rounded-pill bg-card border px-3 py-1.5">
                      <Dot />
                      <Dot delay={0.15} />
                      <Dot delay={0.3} />
                    </div>
                    <span className="text-[11px] text-text-3">Maya is typing…</span>
                  </div>
                </div>
              </div>

              <div className="border-t bg-card px-4 py-2.5">
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-0.5 text-text-3">
                    <CompBtn icon={Bold} />
                    <CompBtn icon={Italic} />
                    <CompBtn icon={Paperclip} />
                    <CompBtn icon={Smile} />
                    <CompBtn icon={AtSign} />
                  </div>
                  <div className="text-[11px] text-text-3">
                    Default:{" "}
                    <span
                      className={
                        effectiveConvChannel === "sms"
                          ? "text-secondary font-medium"
                          : "text-primary font-medium"
                      }
                    >
                      {effectiveConvChannel === "sms" ? "SMS" : "In-App"}
                    </span>
                  </div>
                </div>
                <div className="flex items-end gap-2">
                  <div
                    className={`flex-1 rounded-xl bg-surface border-[1.5px] transition px-3 py-2 ${composerChannel === "sms" ? "border-secondary/40 focus-within:border-secondary" : "border-border focus-within:border-primary"}`}
                  >
                    <textarea
                      rows={1}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder={
                        isExternal
                          ? "SMS only · max 5MB MMS"
                          : composerChannel === "sms"
                            ? "Send an SMS to " + activeConv.name
                            : "Message " + activeConv.name
                      }
                      className="w-full bg-transparent outline-none text-[13px] resize-none placeholder:text-text-3 leading-snug max-h-20"
                    />
                  </div>
                  {!isExternal && (
                    <ChannelToggle
                      value={composerChannel}
                      onChange={setComposerChannel}
                      size="sm"
                    />
                  )}
                  <button
                    className={`grid h-[34px] w-[34px] place-items-center rounded-full text-white shrink-0 transition hover:scale-105 ${composerChannel === "sms" ? "bg-secondary" : "bg-primary"}`}
                    aria-label="Send"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                </div>
                {isExternal && (
                  <div className="mt-1.5 text-[10px] text-text-3 flex items-center gap-1">
                    <Phone className="h-3 w-3" /> SMS only · max 5MB MMS
                  </div>
                )}
              </div>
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
          onDecline={() => setIncomingCall(null)}
          onAccept={() => {
            const c = incomingCall;
            setIncomingCall(null);
            setActiveCall({
              kind: c.kind === "phone" ? "phone" : "inapp-audio",
              name: c.name,
              subtitle: c.subtitle,
              initials: c.initials,
              color: c.color,
              phone: "+1 555 234 5678",
              minimized: false,
              muted: false,
              cameraOn: false,
              sharing: false,
              notesOpen: false,
              startedAt: Date.now(),
            });
          }}
        />
      )}

      {activeCall && (
        <ActiveCallOverlay
          call={activeCall}
          onUpdate={(patch) => setActiveCall((c) => (c ? { ...c, ...patch } : c))}
          onEnd={() => setActiveCall(null)}
        />
      )}
    </div>
  );
}

/* ------- Rail ------- */

const CHAT_SUB_TABS: {
  key: TabKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}[] = [
  { key: "dms", label: "DMs", icon: MessageCircle, badge: 2 },
  { key: "groups", label: "Groups", icon: Users, badge: 5 },
  { key: "broadcast", label: "Cast", icon: Megaphone },
  { key: "people", label: "Ppl", icon: UserCircle2 },
];

const PEOPLE_SUB_TABS: {
  key: PeopleTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "members", label: "Mem", icon: Users },
  { key: "guests", label: "Guest", icon: UserCheck },
  { key: "contacts", label: "Cont", icon: BookUser },
];

const FILES_SUB_TABS: {
  key: FilesTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "all", label: "All", icon: FilesIcon },
  { key: "images", label: "Img", icon: ImageIcon },
  { key: "docs", label: "Docs", icon: FileText },
  { key: "other", label: "Other", icon: FileArchive },
];

function Rail({
  railMode,
  activeTab,
  peopleTab,
  filesTab,
  sidebarOpen,
  onChatParent,
  onOpenChatTab,
  onPeople,
  onPeopleTab,
  onFiles,
  onFilesTab,
  onSettings,
  accountSwitcherOpen,
  setAccountSwitcherOpen,
}: {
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
}) {
  const chatActive = railMode === "chat";
  const peopleActive = railMode === "people";
  const filesActive = railMode === "files";
  const showChatSubs = chatActive || !sidebarOpen;

  return (
    <aside className="w-[64px] shrink-0 bg-navy text-navy-foreground flex flex-col items-center py-2 gap-0.5">
      <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-white text-sm font-semibold mb-1.5">
        W
      </div>

      <RailIcon icon={MessageCircle} label="Chat" active={chatActive} onClick={onChatParent} />
      {showChatSubs && (
        <SubGroup>
          {CHAT_SUB_TABS.map((t) => (
            <SubIcon
              key={t.key}
              icon={t.icon}
              label={t.label}
              active={chatActive && activeTab === t.key}
              onClick={() => onOpenChatTab(t.key)}
              badge={t.badge}
            />
          ))}
        </SubGroup>
      )}

      <div className="my-1.5 h-px w-8 bg-white/10" />

      <RailIcon icon={Users} label="People" active={peopleActive} onClick={onPeople} />
      {peopleActive && (
        <SubGroup>
          {PEOPLE_SUB_TABS.map((t) => (
            <SubIcon
              key={t.key}
              icon={t.icon}
              label={t.label}
              active={peopleTab === t.key}
              onClick={() => onPeopleTab(t.key)}
            />
          ))}
        </SubGroup>
      )}

      <div className="my-1.5 h-px w-8 bg-white/10" />

      <RailIcon icon={FilesIcon} label="Files" active={filesActive} onClick={onFiles} />
      {filesActive && (
        <SubGroup>
          {FILES_SUB_TABS.map((t) => (
            <SubIcon
              key={t.key}
              icon={t.icon}
              label={t.label}
              active={filesTab === t.key}
              onClick={() => onFilesTab(t.key)}
            />
          ))}
        </SubGroup>
      )}

      <div className="my-1.5 h-px w-8 bg-white/10" />

      <RailIcon
        icon={SettingsIcon}
        label="Admin"
        active={railMode === "settings"}
        onClick={onSettings}
      />

      <div className="flex-1" />

      <div className="relative w-full flex justify-center">
        <RailIcon
          icon={ArrowLeftRight}
          label="Accounts"
          active={accountSwitcherOpen}
          onClick={() => setAccountSwitcherOpen(!accountSwitcherOpen)}
        />
        {accountSwitcherOpen && (
          <div className="absolute left-[60px] bottom-0 w-72 rounded-lg bg-card text-text-1 shadow-lg border z-50 overflow-hidden">
            <div className="px-3 py-2 text-[11px] font-medium text-text-3 uppercase tracking-wide border-b">
              Accounts
            </div>
            {ACCOUNTS.map((a) => (
              <button
                key={a.id}
                className="flex w-full items-center gap-3 px-3 py-2 hover:bg-surface text-left"
              >
                <div className="relative shrink-0">
                  <div
                    className="grid h-8 w-8 place-items-center rounded-full text-white text-[11px] font-semibold"
                    style={{ backgroundColor: a.color }}
                  >
                    {a.initials}
                  </div>
                  <PresenceDot
                    status={a.presence}
                    className="absolute -bottom-0.5 -right-0.5 ring-2 ring-white"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-medium truncate">{a.name}</div>
                  <div className="text-[11px] text-text-3 truncate">{a.email}</div>
                </div>
                {a.active && <Check className="h-4 w-4 text-primary shrink-0" />}
              </button>
            ))}
            <div className="border-t">
              <button className="flex w-full items-center gap-2 px-3 py-2.5 text-[13px] font-medium text-primary hover:bg-surface">
                <UserPlus className="h-4 w-4" /> Sign in to another account
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

function SubGroup({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative w-full flex flex-col items-center gap-0.5 py-0.5">
      <span className="absolute left-[14px] top-1 bottom-1 w-[2px] rounded-pill bg-primary/60" />
      {children}
    </div>
  );
}

function SubIcon({
  icon: Icon,
  label,
  active,
  onClick,
  badge,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  active?: boolean;
  onClick?: () => void;
  badge?: number;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      className={`relative flex flex-col items-center justify-center gap-0.5 w-[44px] py-1 rounded-md transition ${
        active ? "bg-primary text-white" : "text-white/55 hover:bg-navy-hover hover:text-white/90"
      }`}
    >
      <div className="relative">
        <Icon className="h-4 w-4" />
        {badge && (
          <span className="absolute -top-1 -right-2 grid place-items-center min-w-[14px] h-[14px] px-1 rounded-pill bg-error text-white text-[9px] font-semibold ring-2 ring-navy">
            {badge}
          </span>
        )}
      </div>
      <span className="text-[9px] leading-none font-medium">{label}</span>
    </button>
  );
}

function RailIcon({
  icon: Icon,
  label,
  active,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      className={`flex flex-col items-center justify-center gap-0.5 w-[52px] py-1.5 rounded-md transition ${
        active ? "bg-primary text-white" : "text-white/55 hover:bg-navy-hover hover:text-white/90"
      }`}
    >
      <Icon className="h-5 w-5" />
      <span className="text-[10px] leading-none font-medium">{label}</span>
    </button>
  );
}

/* ------- Chat sidebar ------- */

const SECTION_META: Record<
  TabKey,
  {
    title: string;
    action: React.ComponentType<{ className?: string }> | null;
    actionLabel?: string;
    searchPlaceholder: string;
  }
> = {
  dms: {
    title: "Direct messages",
    action: Pencil,
    actionLabel: "Compose",
    searchPlaceholder: "Filter DMs",
  },
  groups: {
    title: "Groups",
    action: Plus,
    actionLabel: "New group",
    searchPlaceholder: "Filter groups",
  },
  broadcast: {
    title: "Broadcast channels",
    action: Plus,
    actionLabel: "New channel",
    searchPlaceholder: "Filter channels",
  },
  people: { title: "People", action: null, searchPlaceholder: "Search members" },
};

function ChatSidebar({
  activeTab,
  activeConvId,
  onSelect,
  onCompose,
}: {
  activeTab: TabKey;
  activeConvId: string;
  onSelect: (c: Conversation) => void;
  onCompose: () => void;
}) {
  const meta = SECTION_META[activeTab];
  const ActionIcon = meta.action;
  return (
    <>
      <div className="flex items-center justify-between px-3 h-11 border-b bg-card shrink-0">
        <span className="text-[13px] font-semibold truncate">{meta.title}</span>
        {ActionIcon && (
          <button
            onClick={activeTab === "dms" ? onCompose : undefined}
            title={meta.actionLabel}
            className="grid h-7 w-7 place-items-center rounded-md text-text-3 hover:bg-primary-soft hover:text-primary transition"
          >
            <ActionIcon className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="p-2 border-b bg-card">
        <div className="flex items-center gap-2 rounded-md bg-surface border px-2 py-1.5">
          <Search className="h-3.5 w-3.5 text-text-3" />
          <input
            placeholder={meta.searchPlaceholder}
            className="flex-1 bg-transparent text-[12px] outline-none placeholder:text-text-3 min-w-0"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {CONVERSATIONS[activeTab].map((section) => (
          <div key={section.label} className="py-2">
            <div className="px-3 pb-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-text-3">
                {section.label}
              </span>
            </div>
            {section.items.map((c) => (
              <button
                key={c.id}
                onClick={() => onSelect(c)}
                className={`group w-full flex items-center gap-2 px-2 py-1.5 mx-1 rounded-md transition text-left ${
                  activeConvId === c.id ? "bg-primary-soft" : "hover:bg-border/60"
                }`}
              >
                <div className="relative shrink-0">
                  <div
                    className={`grid h-8 w-8 place-items-center text-white text-[11px] font-semibold ${
                      c.type === "person" || c.type === "external" ? "rounded-full" : "rounded-md"
                    }`}
                    style={{ backgroundColor: c.color }}
                  >
                    {c.type === "broadcast" ? <Megaphone className="h-4 w-4" /> : c.initials}
                  </div>
                  {c.presence && (
                    <PresenceDot
                      status={c.presence}
                      className="absolute -bottom-0.5 -right-0.5 ring-2 ring-surface"
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[13px] font-medium text-text-1 truncate">{c.name}</span>
                    {c.defaultChannel === "sms" && (
                      <span className="rounded-pill bg-secondary-soft text-secondary text-[9px] font-semibold px-1.5 py-0.5">
                        SMS
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-text-3 truncate">{c.preview}</div>
                </div>
                <div className="flex flex-col items-end gap-0.5 shrink-0">
                  {c.time && <span className="text-[10px] text-text-3">{c.time}</span>}
                  {c.unread && (
                    <span className="grid place-items-center min-w-[16px] h-4 px-1 rounded-pill bg-primary text-white text-[10px] font-semibold">
                      {c.unread}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

/* ------- People full-screen ------- */

const MEMBERS = [
  {
    name: "Alex Rivera",
    role: "Admin",
    status: "online" as const,
    channel: "In-App",
    joined: "Jan 12",
    color: "#1558D0",
    initials: "AR",
    email: "alex@acmecorp.com",
    phone: "+1 555 010 2200",
    id: "WS-00421",
  },
  {
    name: "Sarah Johnson",
    role: "Auth User",
    status: "online" as const,
    channel: "SMS + App",
    joined: "Mar 3",
    color: "#7C3AED",
    initials: "SJ",
    email: "sarah@acmecorp.com",
    phone: "+1 555 891 2345",
    id: "WS-00622",
  },
  {
    name: "Mike Torres",
    role: "Member",
    status: "away" as const,
    channel: "In-App",
    joined: "Feb 8",
    color: "#0F8A78",
    initials: "MT",
    email: "mike@acmecorp.com",
    phone: "+1 555 234 5678",
    id: "WS-00733",
  },
  {
    name: "Dan Kim",
    role: "Member",
    status: "offline" as const,
    channel: "In-App",
    joined: "Apr 1",
    color: "#D97706",
    initials: "DK",
    email: "dan@acmecorp.com",
    phone: "+1 555 654 8910",
    id: "WS-00811",
  },
  {
    name: "Priya Raman",
    role: "Member",
    status: "online" as const,
    channel: "In-App",
    joined: "Apr 22",
    color: "#DC2626",
    initials: "PR",
    email: "priya@acmecorp.com",
    phone: "+1 555 233 8821",
    id: "WS-00855",
  },
];

const GUESTS = [
  {
    name: "Carlos Rivera",
    status: "Active",
    joined: "Jun 12, 2026",
    conversations: 3,
    color: "#D97706",
    initials: "CR",
  },
  {
    name: "Ben Watts",
    status: "Pending",
    joined: "May 3, 2026",
    conversations: 1,
    color: "#7C3AED",
    initials: "BW",
  },
];

const CONTACTS = [
  {
    name: "Jane Kim",
    phone: "+1 555 891 2345",
    status: "Invite Sent",
    invited: "3d ago",
    color: "#0F8A78",
    initials: "JK",
  },
  {
    name: "Ben W.",
    phone: "+1 555 234 5678",
    status: "Contact",
    invited: "—",
    color: "#DC2626",
    initials: "BW",
  },
  {
    name: "Carlos V.",
    phone: "+1 555 410 6612",
    status: "Contact",
    invited: "—",
    color: "#1558D0",
    initials: "CV",
  },
];

type PersonRow = {
  name: string;
  color: string;
  initials: string;
  email?: string;
  phone?: string;
  id?: string;
  role?: string;
  status?: string;
};

function PeopleScreen({ tab, setTab }: { tab: PeopleTab; setTab: (t: PeopleTab) => void }) {
  const [selected, setSelected] = useState<PersonRow | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const sectionTitle = tab === "members" ? "Members" : tab === "guests" ? "Guests" : "Contacts";

  return (
    <div className="flex-1 flex min-w-0">
      <main className="flex-1 flex flex-col min-w-0 bg-card">
        <div className="h-14 shrink-0 border-b flex items-center gap-3 px-5">
          <h1 className="text-[18px] font-semibold">People</h1>
          <span className="text-text-3 text-[13px]">/ {sectionTitle}</span>
          <div className="flex-1" />
          <div className="flex items-center gap-2 rounded-md bg-surface border px-2 py-1.5 w-64">
            <Search className="h-3.5 w-3.5 text-text-3" />
            <input
              placeholder={`Search ${sectionTitle.toLowerCase()}…`}
              className="flex-1 bg-transparent text-[12px] outline-none placeholder:text-text-3 min-w-0"
            />
          </div>
          <button className="flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[12px] text-text-2 hover:bg-surface">
            <Filter className="h-3.5 w-3.5" /> Filter
          </button>
          <div className="relative">
            <button
              onClick={() => setAddOpen((v) => !v)}
              className="flex items-center gap-1.5 rounded-md bg-primary text-white px-3 py-1.5 text-[12px] font-medium hover:bg-primary/90"
            >
              <Plus className="h-3.5 w-3.5" /> Add <ChevronDown className="h-3 w-3" />
            </button>
            {addOpen && (
              <div className="absolute right-0 top-full mt-1 w-56 rounded-md bg-card shadow-lg border z-30 overflow-hidden">
                <MenuItem icon={UserPlus} label="Invite member" />
                <MenuItem icon={UserCheck} label="Add guest" />
                <MenuItem icon={BookUser} label="Add contact" />
              </div>
            )}
          </div>
        </div>

        {/* Sub-tabs (mirrors rail) */}
        <div className="px-5 pt-3 flex items-center gap-1 border-b">
          {PEOPLE_SUB_TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => {
                setTab(t.key);
                setSelected(null);
              }}
              className={`px-3 py-2 text-[12px] font-medium border-b-2 -mb-px transition ${
                tab === t.key
                  ? "border-primary text-primary"
                  : "border-transparent text-text-3 hover:text-text-2"
              }`}
            >
              {t.key === "members" ? "Members" : t.key === "guests" ? "Guests" : "Contacts"}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto">
          {tab === "members" && (
            <table className="w-full text-[13px]">
              <thead className="text-[11px] text-text-3 uppercase tracking-wider bg-surface">
                <tr>
                  <th className="text-left px-5 py-2 font-semibold">Name</th>
                  <th className="text-left px-3 py-2 font-semibold">Role</th>
                  <th className="text-left px-3 py-2 font-semibold">Status</th>
                  <th className="text-left px-3 py-2 font-semibold">Channel</th>
                  <th className="text-left px-3 py-2 font-semibold">Joined</th>
                </tr>
              </thead>
              <tbody>
                {MEMBERS.map((m) => (
                  <tr
                    key={m.name}
                    onClick={() => setSelected(m)}
                    className={`cursor-pointer border-b last:border-0 hover:bg-surface ${selected?.name === m.name ? "bg-primary-soft" : ""}`}
                  >
                    <td className="px-5 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="relative">
                          <div
                            className="grid h-8 w-8 place-items-center rounded-full text-white text-[11px] font-semibold"
                            style={{ backgroundColor: m.color }}
                          >
                            {m.initials}
                          </div>
                          <PresenceDot
                            status={m.status}
                            className="absolute -bottom-0.5 -right-0.5 ring-2 ring-card"
                          />
                        </div>
                        <span className="font-medium">{m.name}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <RoleBadge role={m.role} />
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusText status={m.status} />
                    </td>
                    <td className="px-3 py-2.5 text-text-2">{m.channel}</td>
                    <td className="px-3 py-2.5 text-text-3">{m.joined}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === "guests" && (
            <table className="w-full text-[13px]">
              <thead className="text-[11px] text-text-3 uppercase tracking-wider bg-surface">
                <tr>
                  <th className="text-left px-5 py-2 font-semibold">Name</th>
                  <th className="text-left px-3 py-2 font-semibold">Status</th>
                  <th className="text-left px-3 py-2 font-semibold">Joined</th>
                  <th className="text-left px-3 py-2 font-semibold">Conversations</th>
                  <th className="text-right px-5 py-2 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {GUESTS.map((g) => (
                  <tr
                    key={g.name}
                    onClick={() => setSelected(g)}
                    className="cursor-pointer border-b last:border-0 hover:bg-surface"
                  >
                    <td className="px-5 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="grid h-8 w-8 place-items-center rounded-full text-white text-[11px] font-semibold"
                          style={{ backgroundColor: g.color }}
                        >
                          {g.initials}
                        </div>
                        <span className="font-medium">{g.name}</span>
                        <span className="rounded-pill bg-[#FFF3E0] text-[#E65100] text-[9px] font-semibold px-1.5 py-0.5">
                          External
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`rounded-pill text-[10px] font-semibold px-2 py-0.5 ${g.status === "Active" ? "bg-success/10 text-success" : "bg-warning/10 text-warning"}`}
                      >
                        {g.status}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-text-2">{g.joined}</td>
                    <td className="px-3 py-2.5 text-text-2">{g.conversations}</td>
                    <td className="px-5 py-2.5 text-right">
                      <button className="rounded-md border border-primary/30 text-primary text-[11px] font-medium px-2 py-1 hover:bg-primary-soft">
                        Message
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === "contacts" && (
            <table className="w-full text-[13px]">
              <thead className="text-[11px] text-text-3 uppercase tracking-wider bg-surface">
                <tr>
                  <th className="text-left px-5 py-2 font-semibold">Name</th>
                  <th className="text-left px-3 py-2 font-semibold">Phone</th>
                  <th className="text-left px-3 py-2 font-semibold">Status</th>
                  <th className="text-left px-3 py-2 font-semibold">Invited</th>
                  <th className="text-right px-5 py-2 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {CONTACTS.map((c) => (
                  <tr
                    key={c.name}
                    onClick={() => setSelected(c)}
                    className="cursor-pointer border-b last:border-0 hover:bg-surface"
                  >
                    <td className="px-5 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="grid h-8 w-8 place-items-center rounded-full text-white text-[11px] font-semibold"
                          style={{ backgroundColor: c.color }}
                        >
                          {c.initials}
                        </div>
                        <span className="font-medium">{c.name}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-text-2 font-mono text-[12px]">{c.phone}</td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`rounded-pill text-[10px] font-semibold px-2 py-0.5 ${c.status === "Invite Sent" ? "bg-warning/10 text-warning" : "bg-secondary-soft text-secondary"}`}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-text-3">{c.invited}</td>
                    <td className="px-5 py-2.5 text-right">
                      {c.status === "Invite Sent" ? (
                        <button className="rounded-md border border-border text-text-2 text-[11px] font-medium px-2 py-1 hover:bg-surface">
                          Resend
                        </button>
                      ) : (
                        <button className="rounded-md bg-primary text-white text-[11px] font-medium px-2 py-1 hover:bg-primary/90 inline-flex items-center gap-1">
                          <Send className="h-3 w-3" />
                          Invite
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>

      {selected && <PersonDetailPanel person={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

function MenuItem({
  icon: Icon,
  label,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <button className="w-full flex items-center gap-2 px-3 py-2 text-[13px] hover:bg-surface text-left">
      <Icon className="h-4 w-4 text-text-3" /> {label}
    </button>
  );
}

function StatusText({ status }: { status: "online" | "away" | "offline" }) {
  const meta =
    status === "online"
      ? { c: "text-success", label: "Online" }
      : status === "away"
        ? { c: "text-warning", label: "Away" }
        : { c: "text-text-3", label: "Offline" };
  return (
    <span className={`inline-flex items-center gap-1.5 text-[12px] font-medium ${meta.c}`}>
      <span
        className={`h-2 w-2 rounded-full ${status === "online" ? "bg-success" : status === "away" ? "bg-warning" : "bg-text-3"}`}
      />
      {meta.label}
    </span>
  );
}

function PersonDetailPanel({ person, onClose }: { person: PersonRow; onClose: () => void }) {
  return (
    <aside className="w-[320px] shrink-0 bg-card border-l flex flex-col min-h-0">
      <div className="flex items-center justify-between px-4 h-12 border-b">
        <span className="text-[13px] font-semibold">Profile</span>
        <button
          onClick={onClose}
          className="grid h-7 w-7 place-items-center rounded-md text-text-3 hover:bg-surface hover:text-text-1"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="p-4 border-b">
        <div
          className="grid h-14 w-14 place-items-center rounded-full text-white text-base font-semibold"
          style={{ backgroundColor: person.color }}
        >
          {person.initials}
        </div>
        <div className="mt-3 flex items-center gap-2">
          <h2 className="text-[16px] font-semibold">{person.name}</h2>
          <button className="ml-auto grid h-7 w-7 place-items-center rounded-md text-text-3 hover:bg-surface">
            <MoreVertical className="h-4 w-4" />
          </button>
        </div>
        {person.role && (
          <div className="mt-1">
            <RoleBadge role={person.role} />
          </div>
        )}
      </div>
      <div className="p-4 border-b space-y-2 text-[12px]">
        {person.email && <Field label="Email" value={person.email} />}
        {person.phone && <Field label="Phone" value={person.phone} />}
        {person.id && <Field label="Member ID" value={person.id} />}
        <Field label="Source" value="Workspace" />
      </div>
      <div className="p-4 border-b flex gap-2">
        <ActionBtn icon={MessageCircle} label="Message" primary />
        <ActionBtn icon={Phone} label="Call" />
        <ActionBtn icon={MoreVertical} label="More" />
      </div>
      <div className="p-4 border-b">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-text-3 mb-2">
          Shared conversations (3)
        </div>
        {["Dispatch Team", "#all-hands", "Direct messages"].map((s) => (
          <button
            key={s}
            className="w-full flex items-center justify-between py-1.5 text-[12px] hover:text-primary"
          >
            <span>{s}</span>
            <ChevronRight className="h-3.5 w-3.5 text-text-3" />
          </button>
        ))}
      </div>
      <div className="p-4 space-y-2">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-text-3">
          Permissions
        </div>
        <ToggleRow label="Add contacts" />
        <ToggleRow label="Send invites" defaultOn />
        <ToggleRow label="Post broadcast" />
      </div>
    </aside>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-text-3">{label}</span>
      <span className="text-text-1 font-medium truncate">{value}</span>
    </div>
  );
}

function ActionBtn({
  icon: Icon,
  label,
  primary,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  primary?: boolean;
}) {
  return (
    <button
      className={`flex-1 flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[12px] font-medium transition ${primary ? "bg-primary text-white hover:bg-primary/90" : "border text-text-2 hover:bg-surface"}`}
    >
      <Icon className="h-3.5 w-3.5" /> {label}
    </button>
  );
}

/* ------- Files full-screen ------- */

const FILES = [
  {
    name: "Interview_Prep.pdf",
    type: "PDF",
    size: "245 KB",
    by: "You",
    convo: "Sarah Johnson",
    date: "Today",
    kind: "doc" as const,
  },
  {
    name: "route-map.jpg",
    type: "Image",
    size: "1.2 MB",
    by: "Mike Torres",
    convo: "Dispatch Team",
    date: "Yesterday",
    kind: "image" as const,
  },
  {
    name: "Q3_Report.xlsx",
    type: "Excel",
    size: "88 KB",
    by: "Alex Rivera",
    convo: "#all-hands",
    date: "Mon",
    kind: "sheet" as const,
  },
  {
    name: "archive.zip",
    type: "ZIP",
    size: "4.1 MB",
    by: "Dan Kim",
    convo: "Fleet Ops",
    date: "Fri",
    kind: "other" as const,
  },
  {
    name: "onboarding-v3.fig",
    type: "Figma",
    size: "2.4 MB",
    by: "Maya Chen",
    convo: "Design Crit",
    date: "Wed",
    kind: "doc" as const,
  },
  {
    name: "team-photo.jpg",
    type: "Image",
    size: "3.0 MB",
    by: "Priya Raman",
    convo: "All Hands",
    date: "Tue",
    kind: "image" as const,
  },
];

function FilesScreen({ tab, setTab }: { tab: FilesTab; setTab: (t: FilesTab) => void }) {
  const [view, setView] = useState<"list" | "grid">("list");
  const [selected, setSelected] = useState<(typeof FILES)[number] | null>(null);

  const filtered = FILES.filter((f) =>
    tab === "all"
      ? true
      : tab === "images"
        ? f.kind === "image"
        : tab === "docs"
          ? f.kind === "doc" || f.kind === "sheet"
          : f.kind === "other",
  );

  return (
    <div className="flex-1 flex min-w-0">
      <main className="flex-1 flex flex-col min-w-0 bg-card">
        <div className="h-14 shrink-0 border-b flex items-center gap-3 px-5">
          <h1 className="text-[18px] font-semibold">Files</h1>
          <span className="text-text-3 text-[13px] capitalize">/ {tab}</span>
          <div className="flex-1" />
          <div className="flex items-center gap-2 rounded-md bg-surface border px-2 py-1.5 w-64">
            <Search className="h-3.5 w-3.5 text-text-3" />
            <input
              placeholder="Search files…"
              className="flex-1 bg-transparent text-[12px] outline-none placeholder:text-text-3 min-w-0"
            />
          </div>
          <button className="flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[12px] text-text-2 hover:bg-surface">
            <Filter className="h-3.5 w-3.5" /> Filter
          </button>
          <div className="flex items-center rounded-md border overflow-hidden">
            <button
              onClick={() => setView("list")}
              className={`grid h-7 w-7 place-items-center ${view === "list" ? "bg-primary-soft text-primary" : "text-text-3 hover:bg-surface"}`}
            >
              <ListIcon className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setView("grid")}
              className={`grid h-7 w-7 place-items-center ${view === "grid" ? "bg-primary-soft text-primary" : "text-text-3 hover:bg-surface"}`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
          </div>
          <button className="flex items-center gap-1.5 rounded-md bg-primary text-white px-3 py-1.5 text-[12px] font-medium hover:bg-primary/90">
            <Upload className="h-3.5 w-3.5" /> Upload
          </button>
        </div>

        <div className="px-5 pt-3 flex items-center gap-1 border-b">
          {FILES_SUB_TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-3 py-2 text-[12px] font-medium border-b-2 -mb-px transition capitalize ${
                tab === t.key
                  ? "border-primary text-primary"
                  : "border-transparent text-text-3 hover:text-text-2"
              }`}
            >
              {t.key}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {view === "list" ? (
            <table className="w-full text-[13px]">
              <thead className="text-[11px] text-text-3 uppercase tracking-wider">
                <tr className="border-b">
                  <th className="text-left py-2 font-semibold">Name</th>
                  <th className="text-left py-2 font-semibold">Type</th>
                  <th className="text-left py-2 font-semibold">Size</th>
                  <th className="text-left py-2 font-semibold">Shared by</th>
                  <th className="text-left py-2 font-semibold">Conversation</th>
                  <th className="text-left py-2 font-semibold">Date</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((f) => (
                  <tr
                    key={f.name}
                    onClick={() => setSelected(f)}
                    className={`cursor-pointer border-b last:border-0 hover:bg-surface ${selected?.name === f.name ? "bg-primary-soft" : ""}`}
                  >
                    <td className="py-2.5">
                      <div className="flex items-center gap-2.5">
                        <FileIcon kind={f.kind} />
                        <span className="font-medium">{f.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5 text-text-2">{f.type}</td>
                    <td className="py-2.5 text-text-2">{f.size}</td>
                    <td className="py-2.5 text-text-2">{f.by}</td>
                    <td className="py-2.5 text-primary">{f.convo}</td>
                    <td className="py-2.5 text-text-3">{f.date}</td>
                    <td className="py-2.5 text-right">
                      <button className="opacity-0 group-hover:opacity-100 grid h-7 w-7 place-items-center rounded-md text-text-3 hover:bg-surface">
                        <Download className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="grid grid-cols-4 gap-4">
              {filtered.map((f) => (
                <button
                  key={f.name}
                  onClick={() => setSelected(f)}
                  className={`rounded-lg border overflow-hidden text-left hover:border-primary transition ${selected?.name === f.name ? "border-primary ring-1 ring-primary" : ""}`}
                >
                  <div className="aspect-video bg-surface grid place-items-center">
                    <FileIcon kind={f.kind} large />
                  </div>
                  <div className="p-2.5">
                    <div className="text-[12px] font-medium truncate">{f.name}</div>
                    <div className="text-[10px] text-text-3 mt-0.5">
                      {f.size} · {f.date}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </main>

      {selected && (
        <aside className="w-[320px] shrink-0 bg-card border-l flex flex-col min-h-0">
          <div className="flex items-center justify-between px-4 h-12 border-b">
            <span className="text-[13px] font-semibold">File details</span>
            <button
              onClick={() => setSelected(null)}
              className="grid h-7 w-7 place-items-center rounded-md text-text-3 hover:bg-surface hover:text-text-1"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="p-4 border-b">
            <div className="aspect-video rounded-md bg-surface grid place-items-center mb-3">
              <FileIcon kind={selected.kind} large />
            </div>
            <div className="text-[14px] font-semibold truncate">{selected.name}</div>
            <div className="text-[11px] text-text-3">
              {selected.size} · {selected.type}
            </div>
          </div>
          <div className="p-4 border-b space-y-2 text-[12px]">
            <Field label="Shared by" value={selected.by} />
            <Field label="Date" value={selected.date} />
            <Field label="Source" value={selected.convo} />
          </div>
          <div className="p-4 border-b flex gap-2">
            <ActionBtn icon={Download} label="Download" primary />
            <ActionBtn icon={Send} label="Share" />
            <ActionBtn icon={MoreVertical} label="More" />
          </div>
          <div className="p-4">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-text-3 mb-2">
              Also shared in
            </div>
            <button className="w-full flex items-center justify-between py-1.5 text-[12px] hover:text-primary">
              <span>#all-hands</span>
              <ChevronRight className="h-3.5 w-3.5 text-text-3" />
            </button>
            <button className="w-full flex items-center justify-between py-1.5 text-[12px] hover:text-primary">
              <span>Dispatch Team</span>
              <ChevronRight className="h-3.5 w-3.5 text-text-3" />
            </button>
          </div>
        </aside>
      )}
    </div>
  );
}

function FileIcon({ kind, large }: { kind: "image" | "doc" | "sheet" | "other"; large?: boolean }) {
  const map = {
    image: { Icon: ImageIcon, tint: "bg-secondary-soft text-secondary" },
    doc: { Icon: FileText, tint: "bg-primary-soft text-primary" },
    sheet: { Icon: FileSpreadsheet, tint: "bg-success/10 text-success" },
    other: { Icon: FileArchive, tint: "bg-warning/10 text-warning" },
  } as const;
  const { Icon, tint } = map[kind];
  const size = large ? "h-12 w-12" : "h-8 w-8";
  const iconSize = large ? "h-6 w-6" : "h-4 w-4";
  return (
    <div className={`grid ${size} place-items-center rounded-md shrink-0 ${tint}`}>
      <Icon className={iconSize} />
    </div>
  );
}

/* ------- Notifications panel ------- */

function NotificationsPanel({ onClose }: { onClose: () => void }) {
  const [filter, setFilter] = useState<"all" | "mentions" | "replies" | "sms" | "system">("all");
  const items = [
    {
      type: "reply",
      who: "Sarah Johnson",
      avatar: "SJ",
      color: "#7C3AED",
      text: "replied to your message",
      preview: '"Thank you! Is the interview panel or 1:1?"',
      source: "Sarah Johnson · DM",
      time: "9:14 AM",
      unread: true,
    },
    {
      type: "message",
      who: "Mike Torres",
      avatar: "MT",
      color: "#0F8A78",
      text: "sent you a message",
      preview: '"On my way, ETA 25 minutes…"',
      source: "Mike Torres · DM",
      time: "10:22 AM",
      unread: true,
    },
    {
      type: "mention",
      who: "Priya Raman",
      avatar: "PR",
      color: "#DC2626",
      text: "mentioned you in #all-hands",
      preview: '"@you can you review the latest deck?"',
      source: "#all-hands · Group",
      time: "8:50 AM",
      unread: false,
    },
    {
      type: "system",
      who: "System",
      avatar: "",
      color: "#9CA3AF",
      text: "Carlos Rivera accepted invite",
      preview: "Carlos is now a guest in your workspace",
      source: "People · Guests",
      time: "Jun 24",
      unread: false,
    },
  ];
  return (
    <aside className="absolute right-0 top-0 bottom-0 w-[380px] bg-card border-l shadow-xl z-40 flex flex-col">
      <div className="h-12 shrink-0 border-b px-4 flex items-center justify-between">
        <span className="text-[14px] font-semibold">Activity</span>
        <div className="flex items-center gap-1">
          <button className="text-[11px] font-medium text-primary hover:underline">
            Mark all read
          </button>
          <button
            onClick={onClose}
            className="ml-1 grid h-7 w-7 place-items-center rounded-md text-text-3 hover:bg-surface"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      <div className="px-3 py-2 border-b flex items-center gap-1 overflow-x-auto">
        {(["all", "mentions", "replies", "sms", "system"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-2.5 py-1 rounded-pill text-[11px] font-medium capitalize transition ${filter === f ? "bg-primary text-white" : "bg-surface text-text-2 hover:bg-border/60"}`}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto">
        {items.map((n, i) => (
          <button
            key={i}
            className="w-full px-4 py-3 border-b last:border-0 hover:bg-surface text-left flex items-start gap-3"
          >
            {n.type === "system" ? (
              <div className="grid h-8 w-8 place-items-center rounded-full bg-surface border text-text-3 shrink-0">
                <SettingsIcon className="h-3.5 w-3.5" />
              </div>
            ) : (
              <div
                className="grid h-8 w-8 place-items-center rounded-full text-white text-[11px] font-semibold shrink-0"
                style={{ backgroundColor: n.color }}
              >
                {n.avatar}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-[12px]">
                <span className="font-semibold">{n.who}</span>{" "}
                <span className="text-text-2">{n.text}</span>
              </div>
              <div className="text-[11px] text-text-3 truncate mt-0.5">{n.preview}</div>
              <div className="text-[10px] text-primary mt-1">› {n.source}</div>
            </div>
            <div className="flex flex-col items-end gap-1 shrink-0">
              <span className="text-[10px] text-text-3">{n.time}</span>
              {n.unread && <span className="h-2 w-2 rounded-full bg-primary" />}
            </div>
          </button>
        ))}
      </div>
    </aside>
  );
}

/* ------- Search overlay ------- */

function SearchOverlay({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<"all" | "messages" | "people" | "files" | "channels">("all");
  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-start justify-center pt-20"
      onClick={onClose}
    >
      <div
        className="w-[640px] max-w-[92vw] rounded-xl bg-card shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 h-12 border-b">
          <Search className="h-4 w-4 text-text-3" />
          <input
            autoFocus
            placeholder="Search messages, people, files…"
            className="flex-1 bg-transparent outline-none text-[14px] placeholder:text-text-3"
          />
          <button
            onClick={onClose}
            className="grid h-7 w-7 place-items-center rounded-md text-text-3 hover:bg-surface"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="px-3 py-2 border-b flex items-center gap-1">
          {(["all", "messages", "people", "files", "channels"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-2.5 py-1 rounded-pill text-[11px] font-medium capitalize ${tab === t ? "bg-primary text-white" : "bg-surface text-text-2 hover:bg-border/60"}`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="max-h-[60vh] overflow-y-auto">
          <SearchSection label="Recent searches">
            {["Sarah Johnson", "Interview prep", "Fleet maintenance"].map((s) => (
              <button
                key={s}
                className="w-full flex items-center gap-2 px-4 py-2 hover:bg-surface text-left text-[13px]"
              >
                <Clock className="h-3.5 w-3.5 text-text-3" /> {s}
              </button>
            ))}
          </SearchSection>
          <SearchSection label="Messages">
            <ResultRow
              avatar="SJ"
              color="#7C3AED"
              title="Sarah Johnson · DM · Today 9:33 AM"
              subtitle='"Thank you! Is the interview panel or 1:1?"'
            />
            <ResultRow
              avatar="MT"
              color="#0F8A78"
              title="Mike Torres · Dispatch Team · Today 8:12 AM"
              subtitle='"Route 7 backed up near bridge…"'
            />
          </SearchSection>
          <SearchSection label="People">
            <ResultRow
              avatar="SJ"
              color="#7C3AED"
              title="Sarah Johnson"
              subtitle="Candidate · ATS · Online"
            />
            <ResultRow
              avatar="CR"
              color="#D97706"
              title="Carlos Rivera"
              subtitle="External Contact"
            />
          </SearchSection>
          <SearchSection label="Files">
            <ResultRow
              icon={FileText}
              title="Interview_Prep.pdf"
              subtitle="245 KB · Sarah Johnson · Today"
            />
            <ResultRow
              icon={FileSpreadsheet}
              title="Q3_Report.xlsx"
              subtitle="88 KB · Alex Rivera · Mon"
            />
          </SearchSection>
        </div>
      </div>
    </div>
  );
}

function SearchSection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="py-2 border-b last:border-0">
      <div className="px-4 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-text-3">
        {label}
      </div>
      {children}
    </div>
  );
}

function ResultRow({
  avatar,
  color,
  icon: Icon,
  title,
  subtitle,
}: {
  avatar?: string;
  color?: string;
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  subtitle: string;
}) {
  return (
    <button className="w-full flex items-center gap-3 px-4 py-2 hover:bg-surface text-left">
      {avatar ? (
        <div
          className="grid h-8 w-8 place-items-center rounded-full text-white text-[11px] font-semibold shrink-0"
          style={{ backgroundColor: color }}
        >
          {avatar}
        </div>
      ) : Icon ? (
        <div className="grid h-8 w-8 place-items-center rounded-md bg-primary-soft text-primary shrink-0">
          <Icon className="h-4 w-4" />
        </div>
      ) : null}
      <div className="min-w-0 flex-1">
        <div className="text-[12px] font-medium truncate">{title}</div>
        <div className="text-[11px] text-text-3 truncate">{subtitle}</div>
      </div>
    </button>
  );
}

/* ------- New conversation modal ------- */

function NewConversationModal({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<1 | 2>(1);
  const [channel, setChannel] = useState<"inapp" | "sms" | "ask">("inapp");
  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center"
      onClick={onClose}
    >
      <div
        className="w-[480px] max-w-[92vw] rounded-xl bg-card shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 h-12 border-b">
          <span className="text-[14px] font-semibold">New message</span>
          <button
            onClick={onClose}
            className="grid h-7 w-7 place-items-center rounded-md text-text-3 hover:bg-surface"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
        {step === 1 && (
          <div className="p-4">
            <div className="flex items-center gap-2 rounded-md border px-3 py-2 mb-3">
              <span className="text-[12px] text-text-3 shrink-0">To:</span>
              <input
                autoFocus
                placeholder="Search people or contacts…"
                className="flex-1 bg-transparent outline-none text-[13px] placeholder:text-text-3 min-w-0"
              />
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-text-3 px-1 mb-1">
              Suggestions
            </div>
            {MEMBERS.slice(0, 3).map((m) => (
              <button
                key={m.name}
                className="w-full flex items-center gap-2.5 px-2 py-2 rounded-md hover:bg-surface text-left"
              >
                <div className="relative">
                  <div
                    className="grid h-8 w-8 place-items-center rounded-full text-white text-[11px] font-semibold"
                    style={{ backgroundColor: m.color }}
                  >
                    {m.initials}
                  </div>
                  <PresenceDot
                    status={m.status}
                    className="absolute -bottom-0.5 -right-0.5 ring-2 ring-card"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-medium truncate">{m.name}</div>
                  <div className="text-[11px] text-text-3 truncate">{m.role}</div>
                </div>
              </button>
            ))}
            <div className="border-t my-2" />
            <div className="text-[10px] font-semibold uppercase tracking-wider text-text-3 px-1 mb-1">
              Contacts (SMS only)
            </div>
            {CONTACTS.slice(0, 2).map((c) => (
              <button
                key={c.name}
                className="w-full flex items-center gap-2.5 px-2 py-2 rounded-md hover:bg-surface text-left"
              >
                <div
                  className="grid h-8 w-8 place-items-center rounded-full text-white text-[11px] font-semibold shrink-0"
                  style={{ backgroundColor: c.color }}
                >
                  {c.initials}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-medium truncate">{c.name}</div>
                  <div className="text-[11px] text-text-3 truncate font-mono">{c.phone}</div>
                </div>
              </button>
            ))}
            <div className="flex justify-end pt-3 mt-2 border-t">
              <button
                onClick={() => setStep(2)}
                className="rounded-md bg-primary text-white text-[12px] font-medium px-3 py-1.5 hover:bg-primary/90"
              >
                Next →
              </button>
            </div>
          </div>
        )}
        {step === 2 && (
          <div className="p-4">
            <div className="text-[13px] font-medium mb-3">
              Default channel for this conversation
            </div>
            {[
              { id: "inapp", icon: Smartphone, label: "In-App messaging" },
              { id: "sms", icon: MessageSquare, label: "SMS" },
              { id: "ask", icon: AtIcon, label: "Ask each time" },
            ].map((o) => (
              <button
                key={o.id}
                onClick={() => setChannel(o.id as typeof channel)}
                className={`w-full flex items-center gap-3 rounded-md border px-3 py-2.5 mb-2 text-left transition ${channel === o.id ? "border-primary bg-primary-soft" : "hover:bg-surface"}`}
              >
                <span
                  className={`h-4 w-4 rounded-full border-2 ${channel === o.id ? "border-primary" : "border-text-3"} grid place-items-center`}
                >
                  {channel === o.id && <span className="h-2 w-2 rounded-full bg-primary" />}
                </span>
                <o.icon className="h-4 w-4 text-text-2" />
                <span className="text-[13px] font-medium">{o.label}</span>
              </button>
            ))}
            <p className="text-[11px] text-text-3 mt-2">
              Defaults to In-App. You'll see a reminder to choose before each message.
            </p>
            <div className="flex justify-between pt-3 mt-3 border-t">
              <button
                onClick={() => setStep(1)}
                className="text-[12px] text-text-2 hover:text-text-1"
              >
                ← Back
              </button>
              <button
                onClick={onClose}
                className="rounded-md bg-primary text-white text-[12px] font-medium px-3 py-1.5 hover:bg-primary/90"
              >
                Start chat →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ------- Settings ------- */

const SETTINGS_NAV = [
  { group: "General", items: ["Workspace", "Appearance"] },
  { group: "Messaging", items: ["Defaults", "SMS & Providers", "Attachments"] },
  {
    group: "Members & Access",
    items: ["Roles & Permissions", "Invite settings", "External contacts"],
  },
  { group: "Notifications", items: ["Email", "Push", "SMS nudge"] },
  { group: "Integrations", items: ["Connected apps", "Webhooks", "API keys"] },
  { group: "Data & Security", items: ["Data retention", "Audit log", "Security"] },
];

function SettingsScreen() {
  const [active, setActive] = useState("Workspace");
  return (
    <div className="flex-1 flex min-w-0">
      <aside className="w-[220px] shrink-0 bg-surface border-r flex flex-col py-3 overflow-y-auto">
        <div className="px-4 pb-2 text-[14px] font-semibold">Settings</div>
        {SETTINGS_NAV.map((g) => (
          <div key={g.group} className="py-2">
            <div className="px-4 pb-1 text-[10px] font-semibold uppercase tracking-wider text-text-3">
              {g.group}
            </div>
            {g.items.map((i) => (
              <button
                key={i}
                onClick={() => setActive(i)}
                className={`w-full px-4 py-1.5 text-left text-[12px] transition ${active === i ? "bg-primary-soft text-primary font-medium border-l-2 border-primary" : "text-text-2 hover:bg-card"}`}
              >
                {i}
              </button>
            ))}
          </div>
        ))}
      </aside>
      <main className="flex-1 overflow-y-auto bg-card">
        <div className="max-w-2xl p-6 mx-auto">
          <h1 className="text-[22px] font-semibold mb-1">{active}</h1>
          <p className="text-[13px] text-text-3 mb-5">
            Manage {active.toLowerCase()} for your workspace.
          </p>
          {active === "Workspace" && <WorkspaceSettings />}
          {active === "Defaults" && <DefaultsSettings />}
          {active === "SMS & Providers" && <SmsSettings />}
          {active === "Roles & Permissions" && <RolesSettings />}
          {active === "Data retention" && <RetentionSettings />}
          {active === "Audit log" && <AuditLog />}
          {active === "Connected apps" && <ConnectedApps />}
          {active === "API keys" && <ApiKeysSettings />}
          {![
            "Workspace",
            "Defaults",
            "SMS & Providers",
            "Roles & Permissions",
            "Data retention",
            "Audit log",
            "Connected apps",
            "API keys",
          ].includes(active) && (
            <div className="rounded-lg border bg-surface p-6 text-[13px] text-text-3">
              Settings for "{active}" coming soon.
            </div>
          )}
          <div className="flex justify-end gap-2 mt-6 pt-4 border-t">
            <button className="rounded-md border px-3 py-1.5 text-[12px] text-text-2 hover:bg-surface">
              Cancel
            </button>
            <button className="rounded-md bg-primary text-white px-3 py-1.5 text-[12px] font-medium hover:bg-primary/90">
              Save changes
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

function SettingRow({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="py-3 border-b last:border-0 grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-4 items-start">
      <div>
        <div className="text-[13px] font-medium">{label}</div>
        {hint && <div className="text-[11px] text-text-3 mt-0.5">{hint}</div>}
      </div>
      <div>{children}</div>
    </div>
  );
}

function TextField({ value }: { value: string }) {
  return (
    <input
      defaultValue={value}
      className="w-full rounded-md border px-3 py-1.5 text-[13px] outline-none focus:border-primary"
    />
  );
}
function Select({ value, options }: { value: string; options: string[] }) {
  return (
    <select
      defaultValue={value}
      className="w-full rounded-md border px-3 py-1.5 text-[13px] outline-none focus:border-primary bg-card"
    >
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  );
}

function WorkspaceSettings() {
  return (
    <div className="rounded-lg border bg-card divide-y">
      <div className="px-4">
        <SettingRow label="Workspace name">
          <TextField value="Acme Corp" />
        </SettingRow>
        <SettingRow label="Workspace URL">
          <TextField value="workspace.app/acme-corp" />
        </SettingRow>
        <SettingRow label="Logo" hint="Square PNG, 512×512 min.">
          <button className="rounded-md border px-3 py-1.5 text-[12px] hover:bg-surface flex items-center gap-1.5">
            <Upload className="h-3.5 w-3.5" /> Upload logo
          </button>
        </SettingRow>
        <SettingRow label="Description">
          <TextField value="" />
        </SettingRow>
      </div>
      <div className="px-4 py-3">
        <div className="text-[12px] font-semibold text-error uppercase tracking-wider">
          Danger zone
        </div>
        <div className="mt-2 flex items-center justify-between">
          <span className="text-[13px]">Delete workspace</span>
          <button className="rounded-md bg-error text-white px-3 py-1.5 text-[12px] font-medium hover:bg-error/90">
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

function DefaultsSettings() {
  return (
    <div className="rounded-lg border bg-card px-4">
      <SettingRow label="Default channel">
        <Select value="In-App" options={["In-App", "SMS"]} />
      </SettingRow>
      <SettingRow label="Allow channel switch">
        <ToggleRow label="Enabled" defaultOn />
      </SettingRow>
      <SettingRow label="Per-message override">
        <ToggleRow label="Enabled" defaultOn />
      </SettingRow>
      <SettingRow label="MMS size limit">
        <Select value="Auto (Twilio policy)" options={["Auto (Twilio policy)", "1 MB", "5 MB"]} />
      </SettingRow>
    </div>
  );
}

function SmsSettings() {
  return (
    <div className="rounded-lg border bg-card px-4">
      <SettingRow label="SMS provider">
        <Select value="Twilio" options={["Twilio", "MessageBird", "Vonage"]} />
      </SettingRow>
      <SettingRow label="Account SID">
        <TextField value="●●●●●●●●●●●●●●" />
      </SettingRow>
      <SettingRow label="Sender number">
        <TextField value="+1 555 000 0000" />
      </SettingRow>
      <SettingRow label="MMS enabled">
        <ToggleRow label="Enabled" defaultOn />
      </SettingRow>
      <SettingRow label="Delivery receipts">
        <ToggleRow label="Enabled" defaultOn />
      </SettingRow>
      <SettingRow label="SMS nudge">
        <ToggleRow label="Enabled" defaultOn />
      </SettingRow>
      <SettingRow label="Inactivity threshold (min)">
        <TextField value="30" />
      </SettingRow>
    </div>
  );
}

function RolesSettings() {
  const roles = [
    { name: "Admin", desc: "Full access except owner actions" },
    { name: "Authorized User", desc: "Can add contacts, send invites, create broadcasts" },
    { name: "Member", desc: "Standard messaging" },
    { name: "External", desc: "Guest access, own conversations only" },
  ];
  return (
    <>
      <div className="rounded-lg border bg-card overflow-hidden">
        {roles.map((r, i) => (
          <div key={r.name} className={`flex items-center gap-3 px-4 py-3 ${i ? "border-t" : ""}`}>
            <RoleBadge role={r.name === "Authorized User" ? "Auth User" : r.name} />
            <span className="text-[13px] text-text-2 flex-1">{r.desc}</span>
            <button className="text-[11px] text-primary hover:underline">Edit</button>
          </div>
        ))}
      </div>
      <div className="mt-5">
        <div className="text-[13px] font-semibold mb-2">Per-permission overrides</div>
        <div className="rounded-lg border bg-card p-4 space-y-2">
          <div className="flex items-center gap-3 pb-2 border-b">
            <div className="grid h-8 w-8 place-items-center rounded-full bg-[#0F8A78] text-white text-[11px] font-semibold">
              MT
            </div>
            <span className="text-[13px] font-medium">Mike Torres</span>
            <span className="text-[11px] text-text-3">Member</span>
          </div>
          <ToggleRow label="Add contacts" />
          <ToggleRow label="Send invites" />
          <ToggleRow label="Create broadcast" />
          <ToggleRow label="Post in broadcast" />
        </div>
      </div>
    </>
  );
}

function RetentionSettings() {
  return (
    <div className="rounded-lg border bg-card px-4">
      <SettingRow label="Retention period" hint="Default 30 days · Maximum 1 year">
        <Select
          value="30 days"
          options={["7 days", "30 days", "90 days", "180 days", "1 year", "Custom"]}
        />
      </SettingRow>
      <div className="py-3 text-[12px] text-text-2 space-y-1">
        <div>
          <span className="font-medium">Applies to:</span> messages, SMS records, threads,
          attachments, audit log entries.
        </div>
        <div>
          <span className="font-medium">Does not delete:</span> contacts, member profiles, workspace
          settings.
        </div>
      </div>
    </div>
  );
}

function AuditLog() {
  const rows = [
    { dt: "Jun 26 9:14 AM", actor: "Alex Rivera", action: "contact.added", target: "Jane Kim" },
    { dt: "Jun 26 8:00 AM", actor: "Alex Rivera", action: "broadcast.sent", target: "#all-hands" },
    { dt: "Jun 25 4:30 PM", actor: "You", action: "role.changed", target: "Mike Torres" },
    { dt: "Jun 25 2:10 PM", actor: "You", action: "invite.sent", target: "Carlos Rivera" },
    { dt: "Jun 24 11:00 AM", actor: "System", action: "contact.upgraded", target: "Carlos Rivera" },
  ];
  return (
    <div className="rounded-lg border bg-card overflow-hidden">
      <div className="flex items-center gap-2 p-3 border-b">
        <div className="flex items-center gap-2 flex-1 rounded-md border bg-surface px-2 py-1.5">
          <Search className="h-3.5 w-3.5 text-text-3" />
          <input
            placeholder="Search log…"
            className="flex-1 bg-transparent outline-none text-[12px] placeholder:text-text-3"
          />
        </div>
        <button className="rounded-md border px-2.5 py-1.5 text-[12px] hover:bg-surface flex items-center gap-1">
          <Filter className="h-3.5 w-3.5" /> Filter
        </button>
        <button className="rounded-md bg-primary text-white px-3 py-1.5 text-[12px] font-medium hover:bg-primary/90">
          Export CSV
        </button>
      </div>
      <table className="w-full text-[12px]">
        <thead className="text-[10px] text-text-3 uppercase tracking-wider bg-surface">
          <tr>
            <th className="text-left px-4 py-2 font-semibold">Date</th>
            <th className="text-left py-2 font-semibold">Actor</th>
            <th className="text-left py-2 font-semibold">Action</th>
            <th className="text-left px-4 py-2 font-semibold">Target</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b last:border-0 hover:bg-surface">
              <td className="px-4 py-2 text-text-3">{r.dt}</td>
              <td className="py-2 font-medium">{r.actor}</td>
              <td className="py-2 font-mono text-primary">{r.action}</td>
              <td className="px-4 py-2 text-text-2">{r.target}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ConnectedApps() {
  const apps = [
    { name: "ERP Finance", desc: "Invoicing & billing", color: "#1558D0", initials: "ER" },
    { name: "CRM Pro", desc: "Customer relationships", color: "#7C3AED", initials: "CR" },
    { name: "Recruitment ATS", desc: "Hiring pipeline", color: "#0F8A78", initials: "AT" },
    { name: "Dispatch Ops", desc: "Field operations", color: "#D97706", initials: "DO" },
    { name: "Fleet Management", desc: "Vehicle tracking", color: "#DC2626", initials: "FL" },
  ];
  return (
    <div className="rounded-lg border bg-card overflow-hidden">
      {apps.map((a, i) => (
        <div key={a.name} className={`flex items-center gap-3 px-4 py-3 ${i ? "border-t" : ""}`}>
          <div
            className="grid h-9 w-9 place-items-center rounded-md text-white text-[11px] font-semibold"
            style={{ backgroundColor: a.color }}
          >
            {a.initials}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[13px] font-medium">{a.name}</div>
            <div className="text-[11px] text-text-3">{a.desc}</div>
          </div>
          <span className="rounded-pill bg-success/10 text-success text-[10px] font-semibold px-2 py-0.5">
            Connected
          </span>
          <button className="rounded-md border px-2 py-1 text-[11px] hover:bg-surface">
            Configure
          </button>
          <button className="rounded-md border border-error/30 text-error px-2 py-1 text-[11px] hover:bg-error/5">
            Disconnect
          </button>
        </div>
      ))}
    </div>
  );
}

function ApiKeysSettings() {
  return (
    <>
      <div className="flex items-center justify-between mb-3">
        <div className="text-[13px] font-semibold">API keys</div>
        <button className="rounded-md bg-primary text-white px-3 py-1.5 text-[12px] font-medium hover:bg-primary/90 flex items-center gap-1">
          <Plus className="h-3.5 w-3.5" /> Generate new key
        </button>
      </div>
      <div className="rounded-lg border bg-card overflow-hidden">
        <table className="w-full text-[12px]">
          <thead className="text-[10px] text-text-3 uppercase tracking-wider bg-surface">
            <tr>
              <th className="text-left px-4 py-2 font-semibold">Name</th>
              <th className="text-left py-2 font-semibold">Key</th>
              <th className="text-left py-2 font-semibold">Created</th>
              <th className="text-right px-4 py-2 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {[
              { n: "CRM Integration", k: "ws_live_●●●●●1a2b", c: "Jun 1" },
              { n: "ATS Integration", k: "ws_live_●●●●●3c4d", c: "May 12" },
            ].map((r) => (
              <tr key={r.n} className="border-b last:border-0">
                <td className="px-4 py-2 font-medium">{r.n}</td>
                <td className="py-2 font-mono text-text-2">{r.k}</td>
                <td className="py-2 text-text-3">{r.c}</td>
                <td className="px-4 py-2 text-right space-x-2">
                  <button className="text-[11px] text-primary hover:underline">Copy</button>
                  <button className="text-[11px] text-error hover:underline">Revoke</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-6 flex items-center justify-between mb-3">
        <div className="text-[13px] font-semibold">Webhooks</div>
        <button className="rounded-md border px-3 py-1.5 text-[12px] hover:bg-surface flex items-center gap-1">
          <Plug className="h-3.5 w-3.5" /> Add endpoint
        </button>
      </div>
      <div className="rounded-lg border bg-card divide-y">
        {[
          { u: "https://crm.app/webhook", e: "5 events" },
          { u: "https://ats.io/webhook", e: "3 events" },
        ].map((w) => (
          <div key={w.u} className="flex items-center gap-3 px-4 py-3">
            <div className="grid h-8 w-8 place-items-center rounded-md bg-primary-soft text-primary">
              <Mail className="h-3.5 w-3.5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[12px] font-mono truncate">{w.u}</div>
              <div className="text-[11px] text-text-3">{w.e}</div>
            </div>
            <span className="rounded-pill bg-success/10 text-success text-[10px] font-semibold px-2 py-0.5">
              Active
            </span>
            <button className="text-[11px] text-text-2 hover:text-primary">Edit</button>
          </div>
        ))}
      </div>
    </>
  );
}

/* ------- Profile menu ------- */

function ProfileMenu({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [presence, setPresence] = useState<"online" | "away" | "dnd" | "offline">("online");

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onOpenChange(false);
    };
    window.addEventListener("mousedown", handler);
    return () => window.removeEventListener("mousedown", handler);
  }, [open, onOpenChange]);

  const presenceMeta = {
    online: { color: "bg-success", label: "Online" },
    away: { color: "bg-warning", label: "Away" },
    dnd: { color: "bg-error", label: "Do Not Disturb" },
    offline: { color: "bg-text-3", label: "Appear offline" },
  } as const;

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => onOpenChange(!open)}
        className="relative ml-1 grid h-7 w-7 place-items-center rounded-full bg-secondary text-white text-xs font-semibold ring-2 ring-white/20 hover:ring-white/40 transition"
      >
        AK
        <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-success ring-2 ring-navy" />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 w-72 rounded-lg bg-card text-text-1 shadow-xl border z-50 overflow-hidden">
          <div className="p-3 flex items-start gap-3 border-b">
            <div className="grid h-11 w-11 place-items-center rounded-full bg-secondary text-white text-sm font-semibold shrink-0">
              AK
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[15px] font-semibold truncate">Alex Kim</span>
                <span className="rounded-pill bg-primary-soft text-primary text-[9px] font-semibold px-1.5 py-0.5">
                  Admin
                </span>
              </div>
              <div className="text-[12px] text-text-3 truncate">Acme HQ</div>
              <div className="text-[11px] text-text-3">Member ID: WS-00421</div>
            </div>
          </div>

          <div className="px-3 py-2 border-b">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-text-3 mb-1.5">
              Presence
            </div>
            <div className="space-y-0.5">
              {(Object.keys(presenceMeta) as Array<keyof typeof presenceMeta>).map((p) => (
                <button
                  key={p}
                  onClick={() => setPresence(p)}
                  className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-[12px] transition ${
                    presence === p ? "bg-primary-soft text-primary font-medium" : "hover:bg-surface"
                  }`}
                >
                  <span className={`h-2.5 w-2.5 rounded-full ${presenceMeta[p].color}`} />
                  {presenceMeta[p].label}
                  {presence === p && <Check className="h-3.5 w-3.5 ml-auto" />}
                </button>
              ))}
            </div>
          </div>

          <div className="py-1 border-b">
            <ProfileMenuItem icon={UserCog} label="My Profile" />
            <ProfileMenuItem icon={BellRing} label="Notification preferences" />
            <ProfileMenuItem icon={Sliders} label="Personal settings" />
            <ProfileMenuItem icon={ShieldCheck} label="Security & privacy" />
          </div>

          <button className="w-full flex items-center gap-2 px-3 py-2.5 text-[13px] text-error font-medium hover:bg-surface">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

function ProfileMenuItem({
  icon: Icon,
  label,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <button className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-text-1 hover:bg-surface">
      <Icon className="h-4 w-4 text-text-3" />
      {label}
    </button>
  );
}

/* ------- shared helpers ------- */

function PresenceDot({
  status,
  className = "",
}: {
  status: "online" | "away" | "offline";
  className?: string;
}) {
  const color = status === "online" ? "bg-success" : status === "away" ? "bg-warning" : "bg-border";
  return <span className={`block h-2.5 w-2.5 rounded-full ${color} ${className}`} />;
}

function ChannelToggle({
  value,
  onChange,
  disabledChannel,
  size = "md",
}: {
  value: Channel;
  onChange: (c: Channel) => void;
  disabledChannel?: Channel;
  size?: "sm" | "md";
}) {
  const pad = size === "sm" ? "px-2 py-1 text-[10px]" : "px-2.5 py-1 text-[11px]";
  const btn = (
    c: Channel,
    label: string,
    Icon: React.ComponentType<{ className?: string }>,
    activeBg: string,
  ) => {
    const isActive = value === c;
    const isDisabled = disabledChannel === c;
    return (
      <button
        onClick={() => !isDisabled && onChange(c)}
        disabled={isDisabled}
        className={`flex items-center gap-1 rounded-pill font-medium transition ${pad} ${
          isActive
            ? `${activeBg} text-white`
            : isDisabled
              ? "text-text-3/50 cursor-not-allowed"
              : "text-text-2 hover:text-text-1"
        }`}
      >
        <Icon className="h-3 w-3" />
        {label}
      </button>
    );
  };
  return (
    <div className="flex items-center gap-0.5 rounded-pill bg-surface border p-0.5">
      {btn("inapp", "In-App", Smartphone, "bg-primary")}
      {btn("sms", "SMS", MessageSquare, "bg-secondary")}
    </div>
  );
}

function IconBtn({
  icon: Icon,
  onClick,
  active,
}: {
  icon: React.ComponentType<{ className?: string }>;
  onClick?: () => void;
  active?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`grid h-8 w-8 place-items-center rounded-md transition ${
        active ? "bg-primary-soft text-primary" : "text-text-3 hover:bg-surface hover:text-text-1"
      }`}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}

function CompBtn({ icon: Icon }: { icon: React.ComponentType<{ className?: string }> }) {
  return (
    <button className="grid h-7 w-7 place-items-center rounded-md text-text-3 hover:bg-surface hover:text-text-1 transition">
      <Icon className="h-3.5 w-3.5" />
    </button>
  );
}

function ContextPill({ label, value }: { label: string; value: string }) {
  return (
    <span className="rounded-pill bg-surface border text-[10px] px-2 py-0.5">
      <span className="text-text-3">{label}:</span>{" "}
      <span className="text-text-1 font-medium">{value}</span>
    </span>
  );
}

function RoleBadge({ role }: { role: string }) {
  if (role === "Admin")
    return (
      <span className="rounded-pill bg-primary-soft text-primary text-[10px] font-semibold px-2 py-0.5">
        Admin
      </span>
    );
  if (role === "Auth User" || role === "Authorized User")
    return (
      <span className="rounded-pill bg-secondary-soft text-secondary text-[10px] font-semibold px-2 py-0.5">
        Auth User
      </span>
    );
  if (role === "External")
    return (
      <span className="rounded-pill bg-[#FFF3E0] text-[#E65100] text-[10px] font-semibold px-2 py-0.5">
        External
      </span>
    );
  return (
    <span className="rounded-pill bg-surface border text-text-2 text-[10px] font-semibold px-2 py-0.5">
      Member
    </span>
  );
}

function Bubble({ msg, showAuthor }: { msg: Msg; showAuthor: boolean }) {
  const isMe = msg.from === "me";
  const isSms = msg.channel === "sms";
  const bubbleClass = isMe
    ? isSms
      ? "bg-secondary text-white rounded-br-[4px]"
      : "bg-primary text-white rounded-br-[4px]"
    : isSms
      ? "bg-card border border-secondary/30 rounded-bl-[4px]"
      : "bg-card border rounded-bl-[4px]";

  return (
    <div className={`flex gap-2 ${isMe ? "flex-row-reverse" : ""}`}>
      <div className="w-[26px] shrink-0">
        {showAuthor ? (
          <div className="grid h-[26px] w-[26px] place-items-center rounded-full bg-[#1558D0] text-white text-[10px] font-semibold">
            MC
          </div>
        ) : null}
      </div>
      <div className={`flex flex-col gap-0.5 max-w-[75%] ${isMe ? "items-end" : "items-start"}`}>
        {showAuthor && msg.author && (
          <div className="text-[10px] text-text-3 px-1">{msg.author}</div>
        )}
        <div className={`rounded-xl px-3.5 py-2 text-[13px] leading-snug ${bubbleClass}`}>
          {msg.text}
        </div>
        <div className={`flex items-center gap-1.5 px-1 ${isMe ? "flex-row-reverse" : ""}`}>
          <span className="text-[10px] text-text-3">{msg.time}</span>
          <span
            className={`rounded-pill text-[9px] font-medium px-1.5 py-0.5 ${isSms ? "bg-secondary-soft text-secondary" : "bg-primary-soft text-primary"}`}
          >
            {isSms ? "SMS" : "In-App"}
          </span>
          {isMe && msg.status && (
            <span
              className={`flex items-center gap-0.5 text-[10px] ${msg.status === "read" ? "text-secondary" : "text-text-3"}`}
            >
              <CheckCheck className="h-3 w-3" />
              {msg.status[0].toUpperCase() + msg.status.slice(1)}
            </span>
          )}
        </div>
        {msg.reactions && (
          <div className="flex gap-1 px-1 pt-0.5">
            {msg.reactions.map((r, i) => (
              <span
                key={i}
                className="rounded-pill bg-card border text-[11px] px-1.5 py-0.5 flex items-center gap-1"
              >
                {r.emoji} <span className="text-text-2 font-medium">{r.count}</span>
              </span>
            ))}
          </div>
        )}
        {msg.replies && (
          <button className="mt-1 rounded-md bg-card border px-2.5 py-1 text-[11px] text-text-2 hover:border-primary hover:text-primary transition flex items-center gap-1.5">
            <Hash className="h-3 w-3" />
            <span className="font-medium">{msg.replies.count} replies</span>
            <span className="text-text-3">· {msg.replies.names}</span>
          </button>
        )}
      </div>
    </div>
  );
}

function Dot({ delay = 0 }: { delay?: number }) {
  return (
    <span
      className="h-1.5 w-1.5 rounded-full bg-text-3 animate-bounce"
      style={{ animationDelay: `${delay}s`, animationDuration: "0.9s" }}
    />
  );
}

function DetailPanel({
  onClose,
  conv,
  channel,
}: {
  onClose: () => void;
  conv: Conversation;
  channel: Channel;
}) {
  const [tab, setTab] = useState<"members" | "files" | "settings">("members");
  return (
    <aside className="w-[224px] shrink-0 bg-card border-l flex flex-col min-h-0">
      <div className="flex items-center justify-between border-b px-3 h-[50px]">
        <span className="text-[13px] font-semibold">Details</span>
        <button
          onClick={onClose}
          className="grid h-7 w-7 place-items-center rounded-md text-text-3 hover:bg-surface hover:text-text-1"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="grid grid-cols-3 border-b text-[11px] font-medium">
        {(["members", "files", "settings"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`relative py-2 capitalize transition ${tab === t ? "text-primary" : "text-text-3 hover:text-text-2"}`}
          >
            {t}
            {tab === t && (
              <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-pill bg-primary" />
            )}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {tab === "members" && (
          <>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-text-3 mb-1.5">
                In this conversation
              </div>
              {[
                { name: "Alex Kim", role: "Admin", color: "#1558D0", initials: "AK" },
                {
                  name: conv.name,
                  role: conv.external ? "External" : "Member",
                  color: conv.color,
                  initials: conv.initials,
                },
              ].map((m) => (
                <div key={m.name} className="flex items-center gap-2 py-1.5">
                  <div
                    className="grid h-7 w-7 place-items-center rounded-full text-white text-[10px] font-semibold shrink-0"
                    style={{ backgroundColor: m.color }}
                  >
                    {m.initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[12px] font-medium truncate">{m.name}</div>
                  </div>
                  {m.role === "Admin" && (
                    <span className="rounded-pill bg-primary-soft text-primary text-[9px] font-semibold px-1.5 py-0.5">
                      Admin
                    </span>
                  )}
                  {m.role === "External" && (
                    <span className="rounded-pill bg-[#FFF3E0] text-[#E65100] text-[9px] font-semibold px-1.5 py-0.5">
                      External
                    </span>
                  )}
                </div>
              ))}
            </div>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-text-3 mb-1.5">
                Channel
              </div>
              <div className="rounded-md border p-2.5 text-[11px] space-y-1">
                <div className="flex justify-between">
                  <span className="text-text-3">Default</span>
                  <span
                    className={`font-medium ${channel === "sms" ? "text-secondary" : "text-primary"}`}
                  >
                    {channel === "sms" ? "SMS" : "In-App"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-3">Per-msg override</span>
                  <span className="text-text-1 font-medium">Allowed</span>
                </div>
              </div>
            </div>
            {(channel === "sms" || conv.external) && (
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-text-3 mb-1.5">
                  SMS
                </div>
                <div className="rounded-md border border-secondary/30 bg-secondary-soft p-2.5 text-[11px] space-y-1">
                  <div className="flex justify-between">
                    <span className="text-text-2">Number</span>
                    <span className="font-medium text-text-1">+1 415 555 0188</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-2">Receipts</span>
                    <span className="font-medium text-secondary">On</span>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
        {tab === "files" && (
          <div className="space-y-1">
            {[
              { name: "onboarding-v3.fig", size: "2.4 MB", date: "Today" },
              { name: "contract-acme.pdf", size: "812 KB", date: "Yest" },
              { name: "route-map.png", size: "1.1 MB", date: "Mon" },
            ].map((f) => (
              <button
                key={f.name}
                className="w-full flex items-center gap-2 rounded-md border p-2 hover:border-primary transition text-left"
              >
                <div className="grid h-8 w-8 place-items-center rounded-md bg-primary-soft text-primary shrink-0">
                  <FileText className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[12px] font-medium truncate">{f.name}</div>
                  <div className="text-[10px] text-text-3">
                    {f.size} · {f.date}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
        {tab === "settings" && (
          <div className="space-y-2">
            <ToggleRow label="Mute conversation" />
            <ToggleRow label="SMS nudge" defaultOn />
            <div className="pt-2 border-t space-y-2">
              <button className="text-[12px] text-primary font-medium hover:underline">
                Send workspace invite
              </button>
              <button className="block text-[12px] text-error font-medium hover:underline">
                Delete conversation
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

function ToggleRow({ label, defaultOn }: { label: string; defaultOn?: boolean }) {
  const [on, setOn] = useState(!!defaultOn);
  return (
    <button
      onClick={() => setOn((v) => !v)}
      className="w-full flex items-center justify-between py-1.5"
    >
      <span className="text-[12px] text-text-1">{label}</span>
      <span
        className={`relative h-4 w-7 rounded-pill transition ${on ? "bg-primary" : "bg-border"}`}
      >
        <span
          className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all ${on ? "left-3.5" : "left-0.5"}`}
        />
      </span>
    </button>
  );
}

/* ============ Call System ============ */

function CallTypePopover({
  conv,
  onPick,
  onClose,
}: {
  conv: Conversation;
  onPick: (k: CallKind) => void;
  onClose: () => void;
}) {
  const isGroup = conv.type === "group" || conv.type === "broadcast";
  const isExternal = !!conv.external;
  const hasPhone = true; // mock
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest("[data-call-pop]")) onClose();
    };
    setTimeout(() => window.addEventListener("click", h), 0);
    return () => window.removeEventListener("click", h);
  }, [onClose]);

  return (
    <div
      data-call-pop
      className="absolute right-0 top-full mt-1 w-64 rounded-lg bg-card border shadow-lg z-50 overflow-hidden"
    >
      <div className="px-3 py-2 border-b">
        <div className="text-[12px] font-semibold">
          {isGroup ? "Start group call" : "Call " + conv.name}
        </div>
        {isGroup && <div className="text-[11px] text-text-3">{conv.subtitle}</div>}
      </div>
      <button
        disabled={isExternal}
        onClick={() => !isExternal && onPick("inapp-audio")}
        className="w-full flex items-start gap-3 px-3 py-2.5 text-left hover:bg-primary-soft disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <div className="grid h-8 w-8 place-items-center rounded-md bg-primary-soft text-primary shrink-0">
          <Smartphone className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <div className="text-[13px] font-medium text-text-1">In-App call</div>
          <div className="text-[11px] text-text-3">
            {isExternal
              ? "Not on Workspace yet"
              : isGroup
                ? "Calls all members"
                : "Free · Uses internet"}
          </div>
        </div>
      </button>
      {!isGroup && (
        <button
          disabled={!hasPhone}
          onClick={() => hasPhone && onPick("phone")}
          className="w-full flex items-start gap-3 px-3 py-2.5 text-left hover:bg-secondary-soft border-t disabled:opacity-50"
        >
          <div className="grid h-8 w-8 place-items-center rounded-md bg-secondary-soft text-secondary shrink-0">
            <Phone className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[13px] font-medium text-text-1">Phone call</div>
            <div className="text-[11px] text-text-3">
              {hasPhone ? "+1 555 891 2345 · Uses phone network" : "No number on file"}
            </div>
          </div>
        </button>
      )}
      {isGroup && (
        <div className="px-3 py-2 border-t text-[11px] text-text-3">
          Phone call not available for groups
        </div>
      )}
    </div>
  );
}

function IncomingCallOverlay({
  call,
  onAccept,
  onDecline,
}: {
  call: IncomingCall;
  onAccept: () => void;
  onDecline: () => void;
}) {
  const teal = call.kind === "phone";
  return (
    <div
      className="fixed top-16 right-4 z-50 w-72 rounded-xl bg-card shadow-xl border-2 overflow-hidden animate-in slide-in-from-top-2"
      style={{ borderColor: teal ? "#0F8A78" : "#1558D0" }}
    >
      <div
        className="px-3 py-1.5 text-[11px] font-semibold text-white flex items-center gap-1.5"
        style={{ backgroundColor: teal ? "#0F8A78" : "#1558D0" }}
      >
        <PhoneIncoming className="h-3.5 w-3.5" />
        Incoming {teal ? "Phone" : "In-App"} call
      </div>
      <div className="p-4 flex flex-col items-center">
        <div
          className="grid h-14 w-14 place-items-center rounded-full text-white text-base font-semibold"
          style={{ backgroundColor: call.color }}
        >
          {call.initials}
        </div>
        <div className="mt-2 text-[14px] font-semibold">{call.name}</div>
        <div className="text-[11px] text-text-3">{call.subtitle}</div>
        <div className="mt-3 flex items-center gap-3">
          <button
            onClick={onDecline}
            className="grid h-10 w-10 place-items-center rounded-full bg-error text-white hover:bg-error/90"
            aria-label="Decline"
          >
            <PhoneOff className="h-4 w-4" />
          </button>
          <button
            onClick={onAccept}
            className="grid h-10 w-10 place-items-center rounded-full bg-success text-white hover:bg-success/90"
            aria-label="Accept"
          >
            <PhoneCall className="h-4 w-4" />
          </button>
        </div>
        <button
          onClick={onDecline}
          className="mt-3 text-[11px] text-text-3 hover:text-primary flex items-center gap-1"
        >
          <MessageCircle className="h-3 w-3" /> Quick reply instead
        </button>
      </div>
    </div>
  );
}

function CallTimer({ startedAt }: { startedAt: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const s = Math.floor((now - startedAt) / 1000);
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return (
    <span className="tabular-nums">
      {mm}:{ss}
    </span>
  );
}

function ActiveCallOverlay({
  call,
  onUpdate,
  onEnd,
}: {
  call: ActiveCall;
  onUpdate: (patch: Partial<ActiveCall>) => void;
  onEnd: () => void;
}) {
  const teal = call.kind === "phone";
  const accent = teal ? "#0F8A78" : "#1558D0";
  const labelTxt =
    call.kind === "phone"
      ? "Phone Call"
      : call.kind === "inapp-video"
        ? "In-App Video"
        : "In-App Call";

  if (call.minimized) {
    return (
      <div
        className="fixed bottom-4 right-4 z-50 w-80 rounded-xl bg-card shadow-xl border-2 overflow-hidden"
        style={{ borderColor: accent }}
      >
        <div className="flex items-center gap-2 px-3 py-2">
          <div
            className="grid h-8 w-8 place-items-center rounded-full text-white text-[11px] font-semibold shrink-0"
            style={{ backgroundColor: call.color }}
          >
            {call.initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[12px] font-semibold truncate">{call.name}</div>
            <div className="text-[10px] text-text-3 flex items-center gap-1">
              {teal ? <Phone className="h-2.5 w-2.5" /> : <Smartphone className="h-2.5 w-2.5" />}{" "}
              {labelTxt} · <CallTimer startedAt={call.startedAt} />
            </div>
          </div>
          <button
            onClick={() => onUpdate({ minimized: false })}
            className="grid h-7 w-7 place-items-center rounded-md text-text-3 hover:bg-surface"
            aria-label="Expand"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="flex items-center gap-2 border-t px-3 py-2">
          <CallCtrl
            icon={call.muted ? MicOff : Mic}
            active={call.muted}
            onClick={() => onUpdate({ muted: !call.muted })}
            small
          />
          <div className="flex-1" />
          <button
            onClick={onEnd}
            className="grid h-8 w-8 place-items-center rounded-full bg-error text-white hover:bg-error/90"
            aria-label="End call"
          >
            <PhoneOff className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-6">
      <div
        className="w-full max-w-2xl rounded-2xl bg-card shadow-2xl border-2 overflow-hidden flex flex-col"
        style={{ borderColor: accent }}
      >
        <div
          className="flex items-center justify-between px-4 py-2 border-b"
          style={{ backgroundColor: accent, color: "white" }}
        >
          <div className="flex items-center gap-2 text-[12px] font-semibold">
            {teal ? <Phone className="h-3.5 w-3.5" /> : <Smartphone className="h-3.5 w-3.5" />}
            {labelTxt} · <CallTimer startedAt={call.startedAt} />
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => onUpdate({ minimized: true })}
              className="grid h-7 w-7 place-items-center rounded-md hover:bg-white/15"
              aria-label="Minimize"
            >
              <Minimize2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="flex-1 flex">
          <div className="flex-1 p-6 flex flex-col items-center justify-center bg-surface min-h-[280px]">
            {call.kind === "inapp-video" ? (
              <div className="w-full aspect-video rounded-lg bg-text-1 relative overflow-hidden flex items-center justify-center">
                <div
                  className="grid h-24 w-24 place-items-center rounded-full text-white text-2xl font-semibold"
                  style={{ backgroundColor: call.color }}
                >
                  {call.initials}
                </div>
                <div className="absolute bottom-3 right-3 w-28 aspect-video rounded-md bg-text-2 border-2 border-white/40 flex items-center justify-center text-white text-[10px]">
                  Your cam
                </div>
                <div className="absolute top-3 left-3 rounded-pill bg-black/40 text-white text-[10px] px-2 py-0.5">
                  {call.name}
                </div>
              </div>
            ) : call.group ? (
              <div className="w-full grid grid-cols-2 gap-2">
                {call.group.members.map((m) => (
                  <div
                    key={m.name}
                    className={`aspect-video rounded-md bg-text-1 flex items-center justify-center relative ${m.speaking ? "ring-2 ring-primary" : ""}`}
                  >
                    <div
                      className="grid h-12 w-12 place-items-center rounded-full text-white text-sm font-semibold"
                      style={{ backgroundColor: m.color }}
                    >
                      {m.initials}
                    </div>
                    <div className="absolute bottom-1 left-1 rounded-pill bg-black/40 text-white text-[10px] px-1.5 py-0.5">
                      {m.name}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <>
                <div
                  className="grid h-20 w-20 place-items-center rounded-full text-white text-xl font-semibold"
                  style={{ backgroundColor: call.color }}
                >
                  {call.initials}
                </div>
                <div className="mt-3 text-[15px] font-semibold">{call.name}</div>
                <div className="text-[12px] text-text-3">{teal ? call.phone : call.subtitle}</div>
                <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-success font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" />
                  Connected{teal ? " via Twilio Voice" : ""}
                </div>
              </>
            )}
          </div>

          {call.notesOpen && (
            <div className="w-64 border-l p-3 flex flex-col gap-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-text-3">
                Call notes
              </div>
              <div className="text-[11px] text-text-2">{call.name} · Today</div>
              <textarea
                rows={8}
                placeholder="Type your notes here…"
                className="flex-1 rounded-md border bg-surface p-2 text-[12px] outline-none focus:border-primary resize-none"
              />
              <button className="rounded-md bg-primary text-white text-[12px] font-medium py-1.5 hover:bg-primary/90">
                Save to conversation
              </button>
            </div>
          )}
        </div>

        <div className="border-t bg-card px-4 py-3 flex items-center justify-center gap-2">
          <CallCtrl
            icon={call.muted ? MicOff : Mic}
            label={call.muted ? "Unmute" : "Mute"}
            active={call.muted}
            onClick={() => onUpdate({ muted: !call.muted })}
          />
          {call.kind === "inapp-video" && (
            <CallCtrl
              icon={call.cameraOn ? Video : VideoOff}
              label="Cam"
              active={!call.cameraOn}
              onClick={() => onUpdate({ cameraOn: !call.cameraOn })}
            />
          )}
          {call.kind !== "phone" && (
            <CallCtrl
              icon={ScreenShare}
              label="Share"
              active={call.sharing}
              onClick={() => onUpdate({ sharing: !call.sharing })}
            />
          )}
          {call.kind === "phone" && (
            <>
              <CallCtrl icon={Grid3x3} label="Keypad" />
              <CallCtrl
                icon={StickyNote}
                label="Notes"
                active={call.notesOpen}
                onClick={() => onUpdate({ notesOpen: !call.notesOpen })}
              />
            </>
          )}
          {call.kind !== "phone" && call.group && <CallCtrl icon={Users} label="People" />}
          <CallCtrl icon={MoreVertical} label="More" />
          <div className="w-2" />
          <button
            onClick={onEnd}
            className="inline-flex items-center gap-1.5 rounded-full bg-error text-white text-[12px] font-medium px-4 h-10 hover:bg-error/90"
          >
            <PhoneOff className="h-3.5 w-3.5" /> End call
          </button>
        </div>
      </div>
    </div>
  );
}

function CallCtrl({
  icon: Icon,
  label,
  active,
  onClick,
  small,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label?: string;
  active?: boolean;
  onClick?: () => void;
  small?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center justify-center gap-0.5 rounded-lg transition ${small ? "h-8 w-8" : "h-10 min-w-[56px] px-2"} ${active ? "bg-primary text-white" : "bg-surface text-text-1 hover:bg-border/60"}`}
      title={label}
    >
      <Icon className={small ? "h-3.5 w-3.5" : "h-4 w-4"} />
      {!small && label && <span className="text-[9px] font-medium">{label}</span>}
    </button>
  );
}
