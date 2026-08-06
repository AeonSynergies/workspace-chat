import {
  MessageCircle,
  Users,
  Megaphone,
  UserCircle2,
  UserCheck,
  BookUser,
  Files as FilesIcon,
  FileText,
  Image as ImageIcon,
  FileArchive,
  Settings as SettingsIcon,
  ArrowLeftRight,
  UserPlus,
  Check,
} from "lucide-react";
import { PresenceDot } from "@/components/ui/presence-dot";
import type {
  RailProps,
  SubGroupProps,
  SubIconProps,
  RailIconProps,
  TabMeta,
  TabKey,
  PeopleTab,
  FilesTab,
  Account,
} from "@/types";

export const CHAT_SUB_TABS: TabMeta<TabKey>[] = [
  { key: "dms", label: "DMs", icon: MessageCircle, badge: 2 },
  { key: "groups", label: "Groups", icon: Users, badge: 5 },
  { key: "broadcast", label: "Cast", icon: Megaphone },
  { key: "people", label: "Ppl", icon: UserCircle2 },
];

export const PEOPLE_SUB_TABS: TabMeta<PeopleTab>[] = [
  { key: "members", label: "Mem", icon: Users },
  { key: "guests", label: "Guest", icon: UserCheck },
  { key: "contacts", label: "Cont", icon: BookUser },
];

export const FILES_SUB_TABS: TabMeta<FilesTab>[] = [
  { key: "all", label: "All", icon: FilesIcon },
  { key: "images", label: "Img", icon: ImageIcon },
  { key: "docs", label: "Docs", icon: FileText },
  { key: "other", label: "Other", icon: FileArchive },
];

const ACCOUNTS: Account[] = [
  {
    id: "a1",
    name: "Alex Kim",
    email: "alex@acmecorp.com",
    presence: "online",
    active: true,
    color: "#1558D0",
    initials: "AK",
  },
  {
    id: "a2",
    name: "James Wilson",
    email: "james@crmapp.com",
    presence: "away",
    active: false,
    color: "#7C3AED",
    initials: "JW",
  },
  {
    id: "a3",
    name: "Sarah Adams",
    email: "sarah@ats.io",
    presence: "offline",
    active: false,
    color: "#0F8A78",
    initials: "SA",
  },
];

export function Rail({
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
}: RailProps) {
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

function SubGroup({ children }: SubGroupProps) {
  return (
    <div className="relative w-full flex flex-col items-center gap-0.5 py-0.5">
      <span className="absolute left-[14px] top-1 bottom-1 w-[2px] rounded-pill bg-primary/60" />
      {children}
    </div>
  );
}

function SubIcon({ icon: Icon, label, active, onClick, badge }: SubIconProps) {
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

function RailIcon({ icon: Icon, label, active, onClick }: RailIconProps) {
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
