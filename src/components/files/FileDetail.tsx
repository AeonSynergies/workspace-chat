import { X, Download, Send, MoreVertical, ChevronRight } from "lucide-react";
import { FileIcon } from "@/components/files/FileIcon";
import { Field } from "@/components/ui/field";
import { ActionBtn } from "@/components/ui/action-button";
import type { FileDetailProps } from "@/types";

export function FileDetail({ file, onClose, sheet }: FileDetailProps) {
  return (
    <aside
      className={
        sheet
          ? "flex-1 flex flex-col min-h-0 bg-card"
          : "w-[320px] shrink-0 bg-card border-l flex flex-col min-h-0"
      }
    >
      <div className="flex items-center justify-between px-4 h-12 border-b">
        <span className="text-[13px] font-semibold">File details</span>
        <button
          onClick={onClose}
          className="grid h-7 w-7 place-items-center rounded-md text-text-3 hover:bg-surface hover:text-text-1"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="p-4 border-b">
        <div className="aspect-video rounded-md bg-surface grid place-items-center mb-3">
          <FileIcon kind={file.kind} large />
        </div>
        <div className="text-[14px] font-semibold truncate">{file.name}</div>
        <div className="text-[11px] text-text-3">
          {file.size} · {file.type}
        </div>
      </div>
      <div className="p-4 border-b space-y-2 text-[12px]">
        <Field label="Shared by" value={file.by} />
        <Field label="Date" value={file.date} />
        <Field label="Source" value={file.convo} />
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
  );
}
