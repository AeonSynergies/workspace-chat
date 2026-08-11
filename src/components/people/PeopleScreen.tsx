import { useState } from "react";
import { Search, Filter, Plus, ChevronDown } from "lucide-react";
import { PEOPLE_SUB_TABS } from "@/components/layout/Rail.constants";
import { PeopleList } from "@/components/people/PeopleList";
import { PersonDetail } from "@/components/people/PersonDetail";
import { AddPersonModal } from "@/components/people/AddPersonModal";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import type { PeopleScreenProps, PersonRow } from "@/types";

export function PeopleScreen({
  tab,
  setTab,
  onStartInAppCall,
  onStartPhoneCall,
}: PeopleScreenProps) {
  const [selected, setSelected] = useState<PersonRow | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const isMobile = useIsMobile();
  const sectionTitle = tab === "members" ? "Members" : tab === "guests" ? "Guests" : "Contacts";

  return (
    <div className="flex-1 flex min-w-0">
      <main className="flex-1 flex flex-col min-w-0 bg-card">
        <div className="h-14 shrink-0 border-b flex items-center gap-3 px-5">
          <h1 className="text-[18px] font-semibold">People</h1>
          <span className="hidden md:inline text-text-3 text-[13px]">/ {sectionTitle}</span>
          <div className="flex-1" />
          <div className="flex flex-1 md:flex-none items-center gap-2 rounded-md bg-surface border px-2 py-1.5 md:w-64">
            <Search className="h-3.5 w-3.5 text-text-3" />
            <input
              placeholder={`Search ${sectionTitle.toLowerCase()}…`}
              className="flex-1 bg-transparent text-[12px] outline-none placeholder:text-text-3 min-w-0"
            />
          </div>
          <button className="hidden md:flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[12px] text-text-2 hover:bg-surface">
            <Filter className="h-3.5 w-3.5" /> Filter
          </button>
          <div className="relative hidden md:block">
            <button
              onClick={() => setAddOpen((v) => !v)}
              className="flex items-center gap-1.5 rounded-md bg-primary text-white px-3 py-1.5 text-[12px] font-medium hover:bg-primary/90"
            >
              <Plus className="h-3.5 w-3.5" /> Add <ChevronDown className="h-3 w-3" />
            </button>
            <AddPersonModal open={addOpen} />
          </div>
        </div>

        {/* Sub-tabs (mirrors rail) - horizontally scrollable on mobile
            (task item 7); harmless on desktop where they already fit. */}
        <div className="px-5 pt-3 flex items-center gap-1 border-b overflow-x-auto">
          {PEOPLE_SUB_TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => {
                setTab(t.key);
                setSelected(null);
              }}
              className={`shrink-0 whitespace-nowrap px-3 py-2 text-[12px] font-medium border-b-2 -mb-px transition ${
                tab === t.key
                  ? "border-primary text-primary"
                  : "border-transparent text-text-3 hover:text-text-2"
              }`}
            >
              {t.key === "members" ? "Members" : t.key === "guests" ? "Guests" : "Contacts"}
            </button>
          ))}
        </div>

        <PeopleList tab={tab} selected={selected} onSelect={setSelected} />
      </main>

      {/* FAB (task item 7) replaces the header's Add button on mobile. */}
      <div className="md:hidden fixed bottom-20 right-4 z-40">
        <div className="relative">
          <button
            onClick={() => setAddOpen((v) => !v)}
            aria-label="Add"
            className="grid h-14 w-14 place-items-center rounded-full bg-primary text-white shadow-lg"
          >
            <Plus className="h-6 w-6" />
          </button>
          <AddPersonModal open={addOpen} placement="above" />
        </div>
      </div>

      {selected && !isMobile && (
        <PersonDetail
          person={selected}
          onClose={() => setSelected(null)}
          onStartInAppCall={onStartInAppCall}
          onStartPhoneCall={onStartPhoneCall}
        />
      )}
      {isMobile && (
        <Drawer open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
          <DrawerContent className="h-[88vh]">
            <DrawerTitle className="sr-only">{selected?.name ?? "Person"}</DrawerTitle>
            {selected && (
              <PersonDetail
                person={selected}
                onClose={() => setSelected(null)}
                onStartInAppCall={onStartInAppCall}
                onStartPhoneCall={onStartPhoneCall}
                sheet
              />
            )}
          </DrawerContent>
        </Drawer>
      )}
    </div>
  );
}
