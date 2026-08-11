import { Download, Files as FilesIcon } from "lucide-react";
import { FileIcon } from "@/components/files/FileIcon";
import { EmptyState } from "@/components/ui/empty-state";
import { FILES } from "@/components/files/FileList.constants";
import type { FileListProps } from "@/types";

const EMPTY_COPY: Record<FileListProps["tab"], string> = {
  all: "Files shared in this workspace's conversations will show up here.",
  images: "Images shared in conversations will show up here.",
  docs: "Documents and spreadsheets shared in conversations will show up here.",
  other: "Other file types shared in conversations will show up here.",
};

export function FileList({ tab, view, selected, onSelect }: FileListProps) {
  const filtered = FILES.filter((f) =>
    tab === "all"
      ? true
      : tab === "images"
        ? f.kind === "image"
        : tab === "docs"
          ? f.kind === "doc" || f.kind === "sheet"
          : f.kind === "other",
  );

  if (filtered.length === 0) {
    return <EmptyState icon={FilesIcon} title="No files here yet" description={EMPTY_COPY[tab]} />;
  }

  return view === "list" ? (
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
            onClick={() => onSelect(f)}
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
          onClick={() => onSelect(f)}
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
  );
}
