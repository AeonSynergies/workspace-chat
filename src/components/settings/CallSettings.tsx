// Call Settings admin screen (Phase 6 task 6) — toggles workspace-level call
// settings via calls.getSettings/updateSettings. Simplification: like
// OnboardingWizard, this app has no single "current workspace" concept yet
// (see routes/index.tsx), so this screen uses the first workspace returned
// by workspace.list.
import { useEffect, useState } from "react";
import { SettingRow } from "@/components/settings/SettingsFormControls";
import { ToggleRow } from "@/components/ui/toggle-row";
import { Skeleton } from "@/components/ui/skeleton";
import { listWorkspaces, getCallSettings, updateCallSettings } from "@/lib/api";
import { toast } from "@/lib/toast";
import { toastError } from "@/lib/trpc-errors";
import type { CallSettingsBlob } from "@/types";

export function CallSettings() {
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [settings, setSettings] = useState<CallSettingsBlob | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const workspaces = await listWorkspaces();
      const id = workspaces[0]?.id;
      if (!id) return;
      const data = await getCallSettings(id);
      if (cancelled) return;
      setWorkspaceId(id);
      setSettings(data);
    }

    load()
      .catch((err) => toastError(err, "Couldn't load call settings"))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleChange = async (key: keyof CallSettingsBlob, value: boolean) => {
    if (!workspaceId) return;
    const previous = settings;
    const patch: Partial<CallSettingsBlob> = { [key]: value };
    setSettings((prev) => ({ ...prev, ...patch }));
    try {
      await updateCallSettings({ workspaceId, ...patch });
      toast.success("Call settings saved");
    } catch (err) {
      toastError(err, "Couldn't save that setting");
      setSettings(previous);
    }
  };

  if (loading) {
    return (
      <div className="rounded-lg border bg-card px-4 py-3 space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="rounded-lg border bg-card px-4">
      <SettingRow label="In-app calls" hint="WebRTC audio/video calls between members.">
        <ToggleRow
          label="Enabled"
          checked={!!settings?.inAppCallsEnabled}
          onChange={(v) => handleChange("inAppCallsEnabled", v)}
        />
      </SettingRow>
      <SettingRow label="Phone calls" hint="Twilio Voice PSTN calls.">
        <ToggleRow
          label="Enabled"
          checked={!!settings?.phoneCallsEnabled}
          onChange={(v) => handleChange("phoneCallsEnabled", v)}
        />
      </SettingRow>
      <SettingRow label="Call recording">
        <ToggleRow
          label="Enabled"
          checked={!!settings?.recordingEnabled}
          onChange={(v) => handleChange("recordingEnabled", v)}
        />
      </SettingRow>
      <SettingRow label="Group calls">
        <ToggleRow
          label="Enabled"
          checked={!!settings?.groupCallsEnabled}
          onChange={(v) => handleChange("groupCallsEnabled", v)}
        />
      </SettingRow>
    </div>
  );
}
