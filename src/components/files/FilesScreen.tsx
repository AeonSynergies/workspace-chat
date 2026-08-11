import { useState } from "react";
import { Search, Filter, List as ListIcon, LayoutGrid, Upload } from "lucide-react";
import { FILES_SUB_TABS } from "@/components/layout/Rail.constants";
import { FileList } from "@/components/files/FileList";
import { FileDetail } from "@/components/files/FileDetail";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import type { FilesScreenProps, FileItem } from "@/types";

export function FilesScreen({ tab, setTab }: FilesScreenProps) {
  const [view, setView] = useState<"list" | "grid">("list");
  const [selected, setSelected] = useState<FileItem | null>(null);
  const isMobile = useIsMobile();

  return (
    <div className="flex-1 flex min-w-0">
      <main className="flex-1 flex flex-col min-w-0 bg-card">
        <div className="h-14 shrink-0 border-b flex items-center gap-3 px-5">
          <h1 className="text-[18px] font-semibold">Files</h1>
          <span className="hidden md:inline text-text-3 text-[13px] capitalize">/ {tab}</span>
          <div className="flex-1" />
          <div className="flex flex-1 md:flex-none items-center gap-2 rounded-md bg-surface border px-2 py-1.5 md:w-64">
            <Search className="h-3.5 w-3.5 text-text-3" />
            <input
              placeholder="Search files…"
              className="flex-1 bg-transparent text-[12px] outline-none placeholder:text-text-3 min-w-0"
            />
          </div>
          <button className="hidden md:flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[12px] text-text-2 hover:bg-surface">
            <Filter className="h-3.5 w-3.5" /> Filter
          </button>
          <div className="hidden md:flex items-center rounded-md border overflow-hidden">
            <button
              onClick={() => setView("list")}
              className={`grid h-7 w-7 place-items-center ${view === "list" ? "bg-primary-soft text-primary" : "text-text-3 hover:bg-surface"}`}
            >
              <ListIcon className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setView("grid")}
              className={`grid h-7 w-7 place-items-center ${view === "grid" ? "bg-primary-soft text-primary" : "text-text-3 hover:bg-surface"}`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
          </div>
          <button className="hidden md:flex items-center gap-1.5 rounded-md bg-primary text-white px-3 py-1.5 text-[12px] font-medium hover:bg-primary/90">
            <Upload className="h-3.5 w-3.5" /> Upload
          </button>
        </div>

        {/* Horizontally scrollable on mobile (task item 7); harmless on
            desktop where they already fit. */}
        <div className="px-5 pt-3 flex items-center gap-1 border-b overflow-x-auto">
          {FILES_SUB_TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`shrink-0 whitespace-nowrap px-3 py-2 text-[12px] font-medium border-b-2 -mb-px transition capitalize ${
                tab === t.key
                  ? "border-primary text-primary"
                  : "border-transparent text-text-3 hover:text-text-2"
              }`}
            >
              {t.key}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <FileList tab={tab} view={view} selected={selected} onSelect={setSelected} />
        </div>
      </main>

      {/* FAB (task item 7) replaces the header's Upload button on mobile. */}
      <button
        aria-label="Upload"
        className="md:hidden fixed bottom-20 right-4 z-40 grid h-14 w-14 place-items-center rounded-full bg-primary text-white shadow-lg"
      >
        <Upload className="h-6 w-6" />
      </button>

      {selected && !isMobile && <FileDetail file={selected} onClose={() => setSelected(null)} />}
      {isMobile && (
        <Drawer open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
          <DrawerContent className="h-[88vh]">
            <DrawerTitle className="sr-only">{selected?.name ?? "File"}</DrawerTitle>
            {selected && <FileDetail file={selected} onClose={() => setSelected(null)} sheet />}
          </DrawerContent>
        </Drawer>
      )}
    </div>
  );
}
