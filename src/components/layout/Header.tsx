import { useMemo, useState } from "react";
import {
  ChevronDown,
  Check,
  Plus,
  Search,
  Bell,
  BellOff,
  SearchX,
  X,
  Settings as SettingsIcon,
  Clock,
  FileText,
  FileSpreadsheet,
} from "lucide-react";
import { ProfileMenu } from "@/components/profile/ProfileMenu";
import { EmptyState } from "@/components/ui/empty-state";
import type {
  HeaderProps,
  NotificationsPanelProps,
  SearchOverlayProps,
  SearchSectionProps,
  ResultRowProps,
  WorkspaceOption,
  NotificationItem,
  SearchResult,
} from "@/types";

const WORKSPACES: WorkspaceOption[] = [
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
];

export function Header({
  workspaceOpen,
  setWorkspaceOpen,
  notifOpen,
  setNotifOpen,
  onSearchOpen,
  profileOpen,
  setProfileOpen,
  onOpenProfileScreen,
}: HeaderProps) {
  return (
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
              {WORKSPACES.map((w) => (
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
          onClick={onSearchOpen}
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
        <ProfileMenu
          open={profileOpen}
          onOpenChange={setProfileOpen}
          onOpenScreen={onOpenProfileScreen}
        />
      </div>
    </header>
  );
}

export function NotificationsPanel({ onClose }: NotificationsPanelProps) {
  const [filter, setFilter] = useState<"all" | "mentions" | "replies" | "sms" | "system">("all");
  const items: NotificationItem[] = [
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
  // "sms" has no matching NotificationItem.type yet (see the type union in
  // types/index.ts), so that filter tab is always empty — a real path to
  // exercise the empty state below rather than dead code.
  const filtered = items.filter((n) => {
    if (filter === "all") return true;
    if (filter === "mentions") return n.type === "mention";
    if (filter === "replies") return n.type === "reply";
    if (filter === "system") return n.type === "system";
    return false;
  });
  return (
    <aside className="absolute right-0 top-0 bottom-0 w-full md:w-[380px] bg-card border-l shadow-xl z-40 flex flex-col">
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
        {filtered.length === 0 && (
          <EmptyState
            icon={BellOff}
            title="No notifications"
            description={
              filter === "all"
                ? "You're all caught up. New activity will show up here."
                : `Nothing in "${filter}" right now.`
            }
          />
        )}
        {filtered.map((n, i) => (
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

const RECENT_SEARCHES = ["Sarah Johnson", "Interview prep", "Fleet maintenance"];

const SEARCH_RESULTS: SearchResult[] = [
  {
    section: "messages",
    avatar: "SJ",
    color: "#7C3AED",
    title: "Sarah Johnson · DM · Today 9:33 AM",
    subtitle: '"Thank you! Is the interview panel or 1:1?"',
  },
  {
    section: "messages",
    avatar: "MT",
    color: "#0F8A78",
    title: "Mike Torres · Dispatch Team · Today 8:12 AM",
    subtitle: '"Route 7 backed up near bridge…"',
  },
  {
    section: "people",
    avatar: "SJ",
    color: "#7C3AED",
    title: "Sarah Johnson",
    subtitle: "Candidate · ATS · Online",
  },
  {
    section: "people",
    avatar: "CR",
    color: "#D97706",
    title: "Carlos Rivera",
    subtitle: "External Contact",
  },
  {
    section: "files",
    icon: FileText,
    title: "Interview_Prep.pdf",
    subtitle: "245 KB · Sarah Johnson · Today",
  },
  {
    section: "files",
    icon: FileSpreadsheet,
    title: "Q3_Report.xlsx",
    subtitle: "88 KB · Alex Rivera · Mon",
  },
];

export function SearchOverlay({ onClose }: SearchOverlayProps) {
  const [tab, setTab] = useState<"all" | "messages" | "people" | "files" | "channels">("all");
  const [query, setQuery] = useState("");

  const trimmed = query.trim().toLowerCase();
  const matchingRecent = trimmed
    ? RECENT_SEARCHES.filter((s) => s.toLowerCase().includes(trimmed))
    : RECENT_SEARCHES;
  const results = useMemo(() => {
    return SEARCH_RESULTS.filter((r) => {
      if (tab !== "all" && tab !== "channels" && r.section !== tab) return false;
      if (!trimmed) return true;
      return r.title.toLowerCase().includes(trimmed) || r.subtitle.toLowerCase().includes(trimmed);
    });
  }, [tab, trimmed]);
  const byMessages = results.filter((r) => r.section === "messages");
  const byPeople = results.filter((r) => r.section === "people");
  const byFiles = results.filter((r) => r.section === "files");
  const noResults = trimmed !== "" && results.length === 0 && matchingRecent.length === 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-stretch justify-stretch p-0 md:items-start md:justify-center md:pt-20"
      onClick={onClose}
    >
      <div
        className="w-full h-full md:h-auto md:w-[640px] md:max-w-[92vw] rounded-none md:rounded-xl bg-card shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 h-12 border-b">
          <Search className="h-4 w-4 text-text-3" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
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
        <div className="flex-1 md:flex-none overflow-y-auto md:max-h-[60vh]">
          {noResults ? (
            <EmptyState
              icon={SearchX}
              title="No results"
              description={`Nothing matches "${query.trim()}". Try a different name, message, or file.`}
            />
          ) : (
            <>
              {matchingRecent.length > 0 && (
                <SearchSection label="Recent searches">
                  {matchingRecent.map((s) => (
                    <button
                      key={s}
                      onClick={() => setQuery(s)}
                      className="w-full flex items-center gap-2 px-4 py-2 hover:bg-surface text-left text-[13px]"
                    >
                      <Clock className="h-3.5 w-3.5 text-text-3" /> {s}
                    </button>
                  ))}
                </SearchSection>
              )}
              {(tab === "all" || tab === "messages") && byMessages.length > 0 && (
                <SearchSection label="Messages">
                  {byMessages.map((r) => (
                    <ResultRow key={r.title} {...r} />
                  ))}
                </SearchSection>
              )}
              {(tab === "all" || tab === "people") && byPeople.length > 0 && (
                <SearchSection label="People">
                  {byPeople.map((r) => (
                    <ResultRow key={r.title} {...r} />
                  ))}
                </SearchSection>
              )}
              {(tab === "all" || tab === "files") && byFiles.length > 0 && (
                <SearchSection label="Files">
                  {byFiles.map((r) => (
                    <ResultRow key={r.title} {...r} />
                  ))}
                </SearchSection>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function SearchSection({ label, children }: SearchSectionProps) {
  return (
    <div className="py-2 border-b last:border-0">
      <div className="px-4 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-text-3">
        {label}
      </div>
      {children}
    </div>
  );
}

function ResultRow({ avatar, color, icon: Icon, title, subtitle }: ResultRowProps) {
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
