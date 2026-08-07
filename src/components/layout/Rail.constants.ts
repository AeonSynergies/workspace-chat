import {
  MessageCircle,
  Users,
  Megaphone,
  UserCircle2,
  UserCheck,
  BookUser,
  Files as FilesIcon,
  FileText,
  Image as ImageIcon,
  FileArchive,
} from "lucide-react";
import type { TabMeta, TabKey, PeopleTab, FilesTab } from "@/types";

export const CHAT_SUB_TABS: TabMeta<TabKey>[] = [
  { key: "dms", label: "DMs", icon: MessageCircle, badge: 2 },
  { key: "groups", label: "Groups", icon: Users, badge: 5 },
  { key: "broadcast", label: "Cast", icon: Megaphone },
  { key: "people", label: "Ppl", icon: UserCircle2 },
];

export const PEOPLE_SUB_TABS: TabMeta<PeopleTab>[] = [
  { key: "members", label: "Mem", icon: Users },
  { key: "guests", label: "Guest", icon: UserCheck },
  { key: "contacts", label: "Cont", icon: BookUser },
];

export const FILES_SUB_TABS: TabMeta<FilesTab>[] = [
  { key: "all", label: "All", icon: FilesIcon },
  { key: "images", label: "Img", icon: ImageIcon },
  { key: "docs", label: "Docs", icon: FileText },
  { key: "other", label: "Other", icon: FileArchive },
];
