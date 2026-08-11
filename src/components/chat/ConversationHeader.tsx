import { Megaphone, Phone, Video, Search, MoreVertical, PanelRight } from "lucide-react";
import { PresenceDot } from "@/components/ui/presence-dot";
import { ChannelToggle } from "@/components/chat/ChannelToggle";
import { CallTypePopover } from "@/components/calls/CallTypePopover";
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
}: ConversationHeaderProps) {
  const displayPresence = presenceStatus ?? conv.presence;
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
