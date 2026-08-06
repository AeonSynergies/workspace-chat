import { Image as ImageIcon, FileText, FileSpreadsheet, FileArchive } from "lucide-react";
import type { FileIconProps } from "@/types";

export function FileIcon({ kind, large }: FileIconProps) {
  const map = {
    image: { Icon: ImageIcon, tint: "bg-secondary-soft text-secondary" },
    doc: { Icon: FileText, tint: "bg-primary-soft text-primary" },
    sheet: { Icon: FileSpreadsheet, tint: "bg-success/10 text-success" },
    other: { Icon: FileArchive, tint: "bg-warning/10 text-warning" },
  } as const;
  const { Icon, tint } = map[kind];
  const size = large ? "h-12 w-12" : "h-8 w-8";
  const iconSize = large ? "h-6 w-6" : "h-4 w-4";
  return (
    <div className={`grid ${size} place-items-center rounded-md shrink-0 ${tint}`}>
      <Icon className={iconSize} />
    </div>
  );
}
