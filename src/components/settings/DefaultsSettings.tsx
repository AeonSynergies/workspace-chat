import { SettingRow, Select } from "@/components/settings/SettingsFormControls";
import { ToggleRow } from "@/components/ui/toggle-row";

export function DefaultsSettings() {
  return (
    <div className="rounded-lg border bg-card px-4">
      <SettingRow label="Default channel">
        <Select value="In-App" options={["In-App", "SMS"]} />
      </SettingRow>
      <SettingRow label="Allow channel switch">
        <ToggleRow label="Enabled" defaultOn />
      </SettingRow>
      <SettingRow label="Per-message override">
        <ToggleRow label="Enabled" defaultOn />
      </SettingRow>
      <SettingRow label="MMS size limit">
        <Select value="Auto (Twilio policy)" options={["Auto (Twilio policy)", "1 MB", "5 MB"]} />
      </SettingRow>
    </div>
  );
}
