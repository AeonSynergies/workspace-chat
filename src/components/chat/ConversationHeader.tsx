import {
  Megaphone,
  Phone,
  Video,
  Search,
  MoreVertical,
  PanelRight,
  ArrowLeft,
  Info,
} from "lucide-react";
import { PresenceDot } from "@/components/ui/presence-dot";
import { ChannelToggle } from "@/components/chat/ChannelToggle";
import { CallTypePopover } from "@/components/calls/CallTypePopover";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { useIsMobile } from "@/hooks/use-mobile";
import type { ConversationHeaderProps, IconBtnProps } from "@/types";

export function ConversationHeader({
  conv,
  effectiveConvChannel,
  isExternal,
  callPopoverOpen,
  setCallPopoverOpen,
  onStartInAppCall,
  onStartPhoneCall,
  onChannelChange,
  detailOpen,
  setDetailOpen,
  presenceStatus,
  onBack,
  onOpenDetail,
}: ConversationHeaderProps) {
  const isMobile = useIsMobile();
  const displayPresence = presenceStatus ?? conv.presence;

  // Mobile (task item 6): back arrow (replaces the sidebar-toggle icon,
  // which on desktop actually lives one level up in routes/index.tsx, not
  // in this component), name+subtitle, phone, video, a "..." menu holding
  // the channel toggle + search, and an info icon that replaces the
  // detail-panel toggle (pushes mobile Screen 3 instead).
  if (isMobile) {
    return (
      <div className="flex h-[50px] shrink-0 items-center gap-1 border-b px-2">
        <button
          onClick={onBack}
          aria-label="Back"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-md text-text-2 hover:bg-surface"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="relative shrink-0">
          <div
            className={`grid h-9 w-9 place-items-center text-white text-xs font-semibold ${conv.type === "person" || conv.type === "external" ? "rounded-full" : "rounded-md"}`}
            style={{ backgroundColor: conv.color }}
          >
            {conv.type === "broadcast" ? <Megaphone className="h-4 w-4" /> : conv.initials}
          </div>
          {displayPresence && (
            <PresenceDot
              status={displayPresence}
              className="absolute -bottom-0.5 -right-0.5 ring-2 ring-card"
            />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[14px] font-semibold truncate">{conv.name}</div>
          <div className="text-[11px] text-text-3 truncate">{conv.subtitle}</div>
        </div>
        <div className="relative">
          <button
            onClick={() => setCallPopoverOpen((v) => !v)}
            className={`grid h-10 w-10 place-items-center rounded-md transition ${callPopoverOpen ? "bg-primary-soft text-primary" : "text-text-3 hover:bg-surface"}`}
            aria-label="Call"
          >
            <Phone className="h-4 w-4" />
          </button>
          {callPopoverOpen && (
            <CallTypePopover
              conv={conv}
              onInAppCall={(callType) => onStartInAppCall(conv, callType)}
              onPhoneCall={() => onStartPhoneCall(conv)}
              onClose={() => setCallPopoverOpen(false)}
            />
          )}
        </div>
        <button
          onClick={() => onStartInAppCall(conv, "video")}
          aria-label="Video call"
          className="grid h-10 w-10 place-items-center rounded-md text-text-3 hover:bg-surface"
        >
          <Video className="h-4 w-4" />
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              aria-label="More"
              className="grid h-10 w-10 place-items-center rounded-md text-text-3 hover:bg-surface"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <div className="px-2 py-1.5">
              <ChannelToggle
                value={effectiveConvChannel}
                onChange={onChannelChange}
                disabledChannel={isExternal ? "inapp" : undefined}
                size="sm"
              />
            </div>
            <DropdownMenuItem>
              <Search className="h-4 w-4" /> Search in conversation
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <button
          onClick={onOpenDetail}
          aria-label="Conversation details"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-md text-text-3 hover:bg-surface"
        >
          <Info className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-[50px] shrink-0 items-center gap-3 border-b px-4">
      <div className="relative shrink-0">
        <div
          className={`grid h-9 w-9 place-items-center text-white text-xs font-semibold ${conv.type === "person" || conv.type === "external" ? "rounded-full" : "rounded-md"}`}
          style={{ backgroundColor: conv.color }}
        >
          {conv.type === "broadcast" ? <Megaphone className="h-4 w-4" /> : conv.initials}
        </div>
        {displayPresence && (
          <PresenceDot
            status={displayPresence}
            className="absolute -bottom-0.5 -right-0.5 ring-2 ring-card"
          />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-[15px] font-semibold truncate">{conv.name}</span>
          {conv.external && (
            <span className="rounded-pill bg-[#FFF3E0] text-[#E65100] text-[10px] font-semibold px-1.5 py-0.5">
              External
            </span>
          )}
        </div>
        <div className="text-[11px] text-text-3 truncate">{conv.subtitle}</div>
      </div>

      <div className="relative">
        <IconBtn
          icon={Phone}
          onClick={() => setCallPopoverOpen((v) => !v)}
          active={callPopoverOpen}
        />
        {callPopoverOpen && (
          <CallTypePopover
            conv={conv}
            onInAppCall={(callType) => onStartInAppCall(conv, callType)}
            onPhoneCall={() => onStartPhoneCall(conv)}
            onClose={() => setCallPopoverOpen(false)}
          />
        )}
      </div>
      <IconBtn icon={Video} onClick={() => onStartInAppCall(conv, "video")} />
      <ChannelToggle
        value={effectiveConvChannel}
        onChange={onChannelChange}
        disabledChannel={isExternal ? "inapp" : undefined}
        size="md"
      />
      <IconBtn icon={Search} />
      <IconBtn icon={MoreVertical} />
      <IconBtn icon={PanelRight} onClick={() => setDetailOpen((v) => !v)} active={detailOpen} />
    </div>
  );
}

function IconBtn({ icon: Icon, onClick, active }: IconBtnProps) {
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
