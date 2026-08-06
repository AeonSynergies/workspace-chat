import { Download } from "lucide-react";
import { FileIcon } from "@/components/files/FileIcon";
import type { FileListProps, FileItem } from "@/types";

export const FILES: FileItem[] = [
  {
    name: "Interview_Prep.pdf",
    type: "PDF",
    size: "245 KB",
    by: "You",
    convo: "Sarah Johnson",
    date: "Today",
    kind: "doc",
  },
  {
    name: "route-map.jpg",
    type: "Image",
    size: "1.2 MB",
    by: "Mike Torres",
    convo: "Dispatch Team",
    date: "Yesterday",
    kind: "image",
  },
  {
    name: "Q3_Report.xlsx",
    type: "Excel",
    size: "88 KB",
    by: "Alex Rivera",
    convo: "#all-hands",
    date: "Mon",
    kind: "sheet",
  },
  {
    name: "archive.zip",
    type: "ZIP",
    size: "4.1 MB",
    by: "Dan Kim",
    convo: "Fleet Ops",
    date: "Fri",
    kind: "other",
  },
  {
    name: "onboarding-v3.fig",
    type: "Figma",
    size: "2.4 MB",
    by: "Maya Chen",
    convo: "Design Crit",
    date: "Wed",
    kind: "doc",
  },
  {
    name: "team-photo.jpg",
    type: "Image",
    size: "3.0 MB",
    by: "Priya Raman",
    convo: "All Hands",
    date: "Tue",
    kind: "image",
  },
];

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
