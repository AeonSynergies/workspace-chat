import { Skeleton } from "@/components/ui/skeleton";
import type {
  ConversationListSkeletonProps,
  MessageListSkeletonProps,
  TableRowSkeletonProps,
} from "@/types";

// Compositions built on top of the Skeleton atom (ui/skeleton.tsx) —
// shaped to match this app's actual list/detail UIs so a loading state
// doesn't jump-cut into a differently-sized real one.

// Sidebar.tsx's conversation rows.
export function ConversationListSkeleton({ rows = 6 }: ConversationListSkeletonProps) {
  return (
    <div className="p-2 space-y-1">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-2 px-2 py-1.5">
          <Skeleton className="h-8 w-8 rounded-full shrink-0" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-3 w-2/3" />
            <Skeleton className="h-2.5 w-4/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

// MessageThread.tsx's message bubbles.
export function MessageListSkeleton({ rows = 5 }: MessageListSkeletonProps) {
  return (
    <div className="flex-1 p-4 space-y-4">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className={`flex gap-2 ${i % 2 ? "flex-row-reverse" : ""}`}>
          <Skeleton className="h-7 w-7 rounded-full shrink-0" />
          <Skeleton className={`h-10 rounded-xl ${i % 2 ? "w-1/3" : "w-1/2"}`} />
        </div>
      ))}
    </div>
  );
}

// MyProfile.tsx / other profile screens while members.me loads.
export function ProfileSkeleton() {
  return (
    <div className="rounded-lg border bg-card p-6 space-y-6">
      <div className="flex items-center gap-4">
        <Skeleton className="h-16 w-16 rounded-full shrink-0" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="space-y-1.5">
            <Skeleton className="h-2.5 w-20" />
            <Skeleton className="h-8 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

// PeopleList.tsx / FileList.tsx table bodies — pass `columns` to match
// whichever table is loading.
export function TableRowSkeleton({ rows = 5, columns = 4 }: TableRowSkeletonProps) {
  return (
    <table className="w-full text-[13px]">
      <tbody>
        {Array.from({ length: rows }).map((_, r) => (
          <tr key={r} className="border-b last:border-0">
            {Array.from({ length: columns }).map((_, c) => (
              <td key={c} className="px-3 py-2.5">
                <Skeleton className={`h-3.5 ${c === 0 ? "w-32" : "w-16"}`} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
