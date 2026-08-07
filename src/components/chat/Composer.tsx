import { Bold, Italic, Paperclip, Smile, AtSign, ArrowUp, Phone } from "lucide-react";
import { ChannelToggle } from "@/components/chat/ChannelToggle";
import type { ComposerProps, CompBtnProps } from "@/types";

export function Composer({
  draft,
  setDraft,
  composerChannel,
  setComposerChannel,
  effectiveConvChannel,
  isExternal,
  conv,
  onSend,
  onTyping,
}: ComposerProps) {
  const submit = () => {
    if (!draft.trim()) return;
    onSend(draft);
    setDraft("");
  };

  return (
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
            onChange={(e) => {
              setDraft(e.target.value);
              onTyping();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder={
              isExternal
                ? "SMS only · max 5MB MMS"
                : composerChannel === "sms"
                  ? "Send an SMS to " + conv.name
                  : "Message " + conv.name
            }
            className="w-full bg-transparent outline-none text-[13px] resize-none placeholder:text-text-3 leading-snug max-h-20"
          />
        </div>
        {!isExternal && (
          <ChannelToggle value={composerChannel} onChange={setComposerChannel} size="sm" />
        )}
        <button
          onClick={submit}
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
  );
}

function CompBtn({ icon: Icon }: CompBtnProps) {
  return (
    <button className="grid h-7 w-7 place-items-center rounded-md text-text-3 hover:bg-surface hover:text-text-1 transition">
      <Icon className="h-3.5 w-3.5" />
    </button>
  );
}
