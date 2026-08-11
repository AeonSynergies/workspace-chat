// Notification Preferences screen (Phase 6 task 3) — global toggles, email
// frequency, inactivity threshold, and the muted-conversations list fed by
// members.listMutedConversations (unmuted here via members.muteConversation).
import { useEffect, useState } from "react";
import { BellOff, Volume2 } from "lucide-react";
import { SettingRow, Select } from "@/components/settings/SettingsFormControls";
import { ToggleRow } from "@/components/ui/toggle-row";
import { EmptyState } from "@/components/ui/empty-state";
import { ProfileSkeleton } from "@/components/ui/LoadingSkeleton";
import { trpc, getSelf, updateUserNotificationPrefs, listMutedConversations } from "@/lib/api";
import type { MutedConversationRow } from "@/lib/api";
import { toast } from "@/lib/toast";
import { toastError } from "@/lib/trpc-errors";
import type { UserNotificationPrefs } from "@/types";

export function NotificationPrefs() {
  const [prefs, setPrefs] = useState<UserNotificationPrefs | null>(null);
  const [muted, setMuted] = useState<MutedConversationRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getSelf(), listMutedConversations()])
      .then(([self, mutedList]) => {
        if (cancelled) return;
        setPrefs(self.notificationPrefs ?? {});
        setMuted(mutedList);
      })
      .catch((err) => toastError(err, "Couldn't load notification preferences"))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleChange = async <K extends keyof UserNotificationPrefs>(
    key: K,
    value: UserNotificationPrefs[K],
  ) => {
    const previous = prefs;
    setPrefs((prev) => ({ ...prev, [key]: value }));
    try {
      await updateUserNotificationPrefs({ [key]: value } as Partial<UserNotificationPrefs>);
      toast.success("Notification preferences saved");
    } catch (err) {
      toastError(err, "Couldn't save that preference");
      setPrefs(previous);
    }
  };

  const unmute = async (conversationId: string) => {
    try {
      await trpc.members.muteConversation.mutate({ conversationId, muted: false });
      setMuted((prev) => prev.filter((m) => m.conversationId !== conversationId));
      toast.success("Conversation unmuted");
    } catch (err) {
      toastError(err, "Couldn't unmute that conversation");
    }
  };

  if (loading || !prefs) return <ProfileSkeleton />;

  return (
    <div className="space-y-5">
      <div className="rounded-lg border bg-card px-4">
        <SettingRow label="Desktop notifications">
          <ToggleRow
            label="Enabled"
            checked={!!prefs.desktopEnabled}
            onChange={(v) => handleChange("desktopEnabled", v)}
          />
        </SettingRow>
        <SettingRow label="Email notifications">
          <ToggleRow
            label="Enabled"
            checked={!!prefs.emailEnabled}
            onChange={(v) => handleChange("emailEnabled", v)}
          />
        </SettingRow>
        <SettingRow label="SMS notifications">
          <ToggleRow
            label="Enabled"
            checked={!!prefs.smsEnabled}
            onChange={(v) => handleChange("smsEnabled", v)}
          />
        </SettingRow>
        <SettingRow label="Email frequency">
          <Select
            value={prefs.emailFrequency ?? "immediately"}
            options={["immediately", "hourly", "daily", "never"]}
            onChange={(v) =>
              handleChange("emailFrequency", v as UserNotificationPrefs["emailFrequency"])
            }
          />
        </SettingRow>
        <SettingRow label="Inactivity threshold (min)" hint="Nudge after this many minutes idle.">
          <input
            type="number"
            min={1}
            defaultValue={prefs.inactivityThresholdMinutes ?? 30}
            onBlur={(e) => {
              const n = Number(e.target.value);
              if (Number.isFinite(n) && n > 0) handleChange("inactivityThresholdMinutes", n);
            }}
            className="w-full rounded-md border px-3 py-1.5 text-[13px] outline-none focus:border-primary"
          />
        </SettingRow>
      </div>

      <div>
        <div className="text-[13px] font-semibold mb-2 flex items-center gap-1.5">
          <Volume2 className="h-3.5 w-3.5 text-text-3" /> Muted conversations
        </div>
        <div className="rounded-lg border bg-card overflow-hidden">
          {muted.length === 0 ? (
            <EmptyState
              icon={BellOff}
              title="No muted conversations"
              description="Conversations you mute will show up here so you can unmute them later."
            />
          ) : (
            muted.map((m, i) => (
              <div
                key={m.id}
                className={`flex items-center gap-3 px-4 py-2.5 ${i ? "border-t" : ""}`}
              >
                <div
                  className="grid h-8 w-8 place-items-center rounded-full text-white text-[11px] font-semibold shrink-0"
                  style={{ backgroundColor: m.conversation.color }}
                >
                  {m.conversation.initials}
                </div>
                <span className="text-[13px] font-medium flex-1 truncate">
                  {m.conversation.name}
                </span>
                <button
                  onClick={() => unmute(m.conversationId)}
                  className="rounded-md border px-2 py-1 text-[11px] font-medium text-text-2 hover:bg-surface"
                >
                  Unmute
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
