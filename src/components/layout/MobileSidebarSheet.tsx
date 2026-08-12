import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { Sidebar } from "@/components/layout/Sidebar";
import { CHAT_SUB_TABS } from "@/components/layout/Rail.constants";
import type { MobileSidebarSheetProps } from "@/types";

// vaul bottom sheet (task item 4) for re-opening the conversation list
// without leaving whatever chat screen is currently showing - BottomNav
// opens this when the Chat tab is tapped while already on the chat
// section. Selecting a conversation both dismisses the sheet and navigates
// the mobile nav stack to the conversation screen (see WorkspaceApp).
export function MobileSidebarSheet({
  open,
  onOpenChange,
  activeTab,
  onTabChange,
  activeConvId,
  onSelect,
  onCompose,
}: MobileSidebarSheetProps) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="h-[85vh]">
        <DrawerTitle className="sr-only">Conversations</DrawerTitle>
        <MobileTabBar tabs={CHAT_SUB_TABS} active={activeTab} onChange={onTabChange} />
        <div className="flex-1 flex flex-col min-h-0">
          <Sidebar
            activeTab={activeTab}
            activeConvId={activeConvId}
            onSelect={onSelect}
            onCompose={onCompose}
          />
        </div>
      </DrawerContent>
    </Drawer>
  );
}
