import { useState } from "react";
import { X, MoreVertical, MessageCircle, Phone, Video, ChevronRight } from "lucide-react";
import { RoleBadge } from "@/components/ui/role-badge";
import { Field } from "@/components/ui/field";
import { ActionBtn } from "@/components/ui/action-button";
import { ToggleRow } from "@/components/ui/toggle-row";
import { CallTypePopover } from "@/components/calls/CallTypePopover";
import type { PersonDetailProps, Conversation } from "@/types";

export function PersonDetail({
  person,
  onClose,
  onStartInAppCall,
  onStartPhoneCall,
  sheet,
}: PersonDetailProps) {
  const [callPopoverOpen, setCallPopoverOpen] = useState(false);

  // CallTypePopover/useCall work in terms of Conversation, but the People
  // screen only has a PersonRow - this adapts one to the other rather than
  // threading a second call-target shape through the call stack.
  const personConv: Conversation = {
    id: person.id ?? person.name,
    name: person.name,
    preview: "",
    time: "",
    defaultChannel: "inapp",
    type: "person",
    initials: person.initials,
    color: person.color,
    subtitle: person.role ?? "",
    phone: person.phone,
  };

  return (
    <aside
      className={
        sheet
          ? "flex-1 flex flex-col min-h-0 bg-card"
          : "w-[320px] shrink-0 bg-card border-l flex flex-col min-h-0"
      }
    >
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
        <div className="relative flex-1">
          <ActionBtn icon={Phone} label="Call" onClick={() => setCallPopoverOpen((v) => !v)} />
          {callPopoverOpen && (
            <CallTypePopover
              conv={personConv}
              onInAppCall={(callType) => {
                setCallPopoverOpen(false);
                onStartInAppCall(personConv, callType);
              }}
              onPhoneCall={() => {
                setCallPopoverOpen(false);
                onStartPhoneCall(personConv);
              }}
              onClose={() => setCallPopoverOpen(false)}
            />
          )}
        </div>
        <ActionBtn
          icon={Video}
          label="Video"
          onClick={() => onStartInAppCall(personConv, "video")}
        />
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
