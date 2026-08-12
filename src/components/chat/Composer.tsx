import { useRef, useState } from "react";
import {
  Bold,
  Italic,
  Paperclip,
  Smile,
  AtSign,
  ArrowUp,
  Phone,
  X,
  AlertTriangle,
  Plus,
} from "lucide-react";
import { ChannelToggle } from "@/components/chat/ChannelToggle";
import { useIsMobile } from "@/hooks/use-mobile";
import type { ComposerProps, CompBtnProps } from "@/types";

const MAX_MMS_BYTES = 5 * 1024 * 1024;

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
  const isMobile = useIsMobile();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [toolbarOpen, setToolbarOpen] = useState(false);

  const isSms = composerChannel === "sms";
  const noPhoneOnFile = isSms && !conv.phone;

  const submit = () => {
    if (!draft.trim() || noPhoneOnFile || fileError) return;
    onSend(draft, attachedFile ?? undefined);
    setDraft("");
    setAttachedFile(null);
    setFileError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleFileSelect = (file: File | undefined) => {
    if (!file) return;
    if (isSms && file.size > MAX_MMS_BYTES) {
      setFileError("File too large for MMS. Maximum size is 5MB.");
      setAttachedFile(null);
      return;
    }
    setFileError(null);
    setAttachedFile(file);
  };

  // Mobile (task item 5): full-width input, toolbar icons hidden behind a
  // "+" button that reveals them (plus the per-message channel toggle,
  // moved here instead of living next to send like on desktop) as a row
  // above the keyboard. Send always stays to the right of the input. Every
  // interactive element here is >=44px for touch.
  if (isMobile) {
    return (
      <div className="border-t bg-card px-3 py-2">
        {attachedFile && (
          <div className="mb-1.5 flex items-center gap-2 rounded-md border bg-surface px-2 py-1 text-[11px] max-w-fit">
            {isSms && (
              <span className="rounded-pill bg-secondary-soft text-secondary text-[9px] font-semibold px-1.5 py-0.5">
                MMS
              </span>
            )}
            <span className="text-text-2 truncate max-w-[200px]">{attachedFile.name}</span>
            <button
              onClick={() => {
                setAttachedFile(null);
                setFileError(null);
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}
              className="text-text-3 hover:text-text-1"
              aria-label="Remove attachment"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}

        {fileError && (
          <div className="mb-1.5 text-[11px] text-error flex items-center gap-1">
            <AlertTriangle className="h-3 w-3 shrink-0" /> {fileError}
          </div>
        )}

        {noPhoneOnFile && (
          <div className="mb-1.5 flex items-center gap-2 text-[11px] text-error">
            <AlertTriangle className="h-3 w-3 shrink-0" />
            <span>No phone number on file. Add one in their profile.</span>
            <button className="rounded-md border border-error/40 px-2 py-0.5 text-error hover:bg-error/10 transition shrink-0">
              Add Phone Number
            </button>
          </div>
        )}

        {toolbarOpen && (
          <div className="mb-2 flex items-center gap-1 overflow-x-auto rounded-lg border bg-surface p-1.5">
            <CompBtn icon={Bold} large />
            <CompBtn icon={Italic} large />
            <CompBtn icon={Paperclip} onClick={() => fileInputRef.current?.click()} large />
            <CompBtn icon={Smile} large />
            <CompBtn icon={AtSign} large />
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={(e) => handleFileSelect(e.target.files?.[0])}
            />
            {!isExternal && (
              <div className="ml-auto">
                <ChannelToggle value={composerChannel} onChange={setComposerChannel} size="sm" />
              </div>
            )}
          </div>
        )}

        <div className="flex items-end gap-2">
          <button
            onClick={() => setToolbarOpen((v) => !v)}
            aria-label="More options"
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-full transition ${toolbarOpen ? "bg-primary-soft text-primary" : "text-text-3 hover:bg-surface"}`}
          >
            <Plus className="h-5 w-5" />
          </button>
          <div
            className={`flex-1 min-w-0 min-h-[44px] flex items-center rounded-xl bg-surface border-[1.5px] transition px-3 ${composerChannel === "sms" ? "border-secondary/40 focus-within:border-secondary" : "border-border focus-within:border-primary"}`}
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
          <button
            onClick={submit}
            disabled={noPhoneOnFile || !!fileError}
            className={`grid h-11 w-11 place-items-center rounded-full text-white shrink-0 transition disabled:opacity-40 disabled:cursor-not-allowed ${composerChannel === "sms" ? "bg-secondary" : "bg-primary"}`}
            aria-label="Send"
          >
            <ArrowUp className="h-5 w-5" />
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

  return (
    <div className="border-t bg-card px-4 py-2.5">
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-0.5 text-text-3">
          <CompBtn icon={Bold} />
          <CompBtn icon={Italic} />
          <CompBtn icon={Paperclip} onClick={() => fileInputRef.current?.click()} />
          <CompBtn icon={Smile} />
          <CompBtn icon={AtSign} />
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={(e) => handleFileSelect(e.target.files?.[0])}
          />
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

      {attachedFile && (
        <div className="mb-1.5 flex items-center gap-2 rounded-md border bg-surface px-2 py-1 text-[11px] max-w-fit">
          {isSms && (
            <span className="rounded-pill bg-secondary-soft text-secondary text-[9px] font-semibold px-1.5 py-0.5">
              MMS
            </span>
          )}
          <span className="text-text-2 truncate max-w-[200px]">{attachedFile.name}</span>
          <button
            onClick={() => {
              setAttachedFile(null);
              setFileError(null);
              if (fileInputRef.current) fileInputRef.current.value = "";
            }}
            className="text-text-3 hover:text-text-1"
            aria-label="Remove attachment"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {fileError && (
        <div className="mb-1.5 text-[11px] text-error flex items-center gap-1">
          <AlertTriangle className="h-3 w-3 shrink-0" /> {fileError}
        </div>
      )}

      {noPhoneOnFile && (
        <div className="mb-1.5 flex items-center gap-2 text-[11px] text-error">
          <AlertTriangle className="h-3 w-3 shrink-0" />
          <span>No phone number on file. Add one in their profile.</span>
          <button className="rounded-md border border-error/40 px-2 py-0.5 text-error hover:bg-error/10 transition shrink-0">
            Add Phone Number
          </button>
        </div>
      )}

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
          disabled={noPhoneOnFile || !!fileError}
          className={`grid h-[34px] w-[34px] place-items-center rounded-full text-white shrink-0 transition hover:scale-105 disabled:opacity-40 disabled:hover:scale-100 disabled:cursor-not-allowed ${composerChannel === "sms" ? "bg-secondary" : "bg-primary"}`}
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

function CompBtn({ icon: Icon, onClick, active, large }: CompBtnProps) {
  return (
    <button
      onClick={onClick}
      className={`grid shrink-0 place-items-center rounded-md transition ${large ? "h-11 w-11" : "h-7 w-7"} ${active ? "bg-primary-soft text-primary" : "text-text-3 hover:bg-surface hover:text-text-1"}`}
    >
      <Icon className={large ? "h-4 w-4" : "h-3.5 w-3.5"} />
    </button>
  );
}
