// Personal Settings screen (Phase 6 task 2) — theme/density/font-size,
// message-behavior toggles, sound toggles. Each change is merged against the
// last-fetched settings blob client-side and sent to members.updateSettings
// as a single-key partial (see handleChange below), matching the router's
// documented merge-and-send-only-changed-keys convention.
import { useEffect, useState } from "react";
import { SettingRow, Select } from "@/components/settings/SettingsFormControls";
import { ToggleRow } from "@/components/ui/toggle-row";
import { ProfileSkeleton } from "@/components/ui/LoadingSkeleton";
import { getSelf, updateUserSettings } from "@/lib/api";
import { toast } from "@/lib/toast";
import { toastError } from "@/lib/trpc-errors";
import { applyTheme, type ThemePreference } from "@/lib/theme";
import type { UserSettings } from "@/types";

export function PersonalSettings() {
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getSelf()
      .then((data) => {
        if (cancelled) return;
        setSettings(data.settings ?? {});
      })
      .catch((err) => toastError(err, "Couldn't load your settings"))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleChange = async <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => {
    const next = { ...settings, [key]: value };
    setSettings(next);
    if (key === "theme") applyTheme(value as ThemePreference);
    try {
      await updateUserSettings({ [key]: value } as Partial<UserSettings>);
      toast.success("Settings saved");
    } catch (err) {
      toastError(err, "Couldn't save that setting");
      setSettings(settings);
      if (key === "theme") applyTheme((settings?.theme ?? "system") as ThemePreference);
    }
  };

  if (loading || !settings) return <ProfileSkeleton />;

  return (
    <div className="space-y-5">
      <div className="rounded-lg border bg-card px-4">
        <SettingRow label="Theme" hint="Applies immediately across the app.">
          <Select
            value={settings.theme ?? "system"}
            options={["light", "dark", "system"]}
            onChange={(v) => handleChange("theme", v as UserSettings["theme"])}
          />
        </SettingRow>
        <SettingRow label="Density">
          <Select
            value={settings.density ?? "comfortable"}
            options={["comfortable", "compact"]}
            onChange={(v) => handleChange("density", v as UserSettings["density"])}
          />
        </SettingRow>
        <SettingRow label="Font size">
          <Select
            value={settings.fontSize ?? "medium"}
            options={["small", "medium", "large"]}
            onChange={(v) => handleChange("fontSize", v as UserSettings["fontSize"])}
          />
        </SettingRow>
      </div>

      <div className="rounded-lg border bg-card px-4">
        <SettingRow label="Send on Enter" hint="Enter sends, Shift+Enter for a new line.">
          <ToggleRow
            label="Enabled"
            checked={!!settings.sendOnEnter}
            onChange={(v) => handleChange("sendOnEnter", v)}
          />
        </SettingRow>
        <SettingRow label="Show read receipts">
          <ToggleRow
            label="Enabled"
            checked={!!settings.showReadReceipts}
            onChange={(v) => handleChange("showReadReceipts", v)}
          />
        </SettingRow>
      </div>

      <div className="rounded-lg border bg-card px-4">
        <SettingRow label="Message sound">
          <ToggleRow
            label="Enabled"
            checked={!!settings.messageSound}
            onChange={(v) => handleChange("messageSound", v)}
          />
        </SettingRow>
        <SettingRow label="Call ringtone">
          <ToggleRow
            label="Enabled"
            checked={!!settings.callRingtone}
            onChange={(v) => handleChange("callRingtone", v)}
          />
        </SettingRow>
      </div>
    </div>
  );
}
