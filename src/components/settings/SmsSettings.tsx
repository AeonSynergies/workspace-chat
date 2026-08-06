import { SettingRow, TextField, Select } from "@/components/settings/SettingsFormControls";
import { ToggleRow } from "@/components/ui/toggle-row";

export function SmsSettings() {
  return (
    <div className="rounded-lg border bg-card px-4">
      <SettingRow label="SMS provider">
        <Select value="Twilio" options={["Twilio", "MessageBird", "Vonage"]} />
      </SettingRow>
      <SettingRow label="Account SID">
        <TextField value="●●●●●●●●●●●●●●" />
      </SettingRow>
      <SettingRow label="Sender number">
        <TextField value="+1 555 000 0000" />
      </SettingRow>
      <SettingRow label="MMS enabled">
        <ToggleRow label="Enabled" defaultOn />
      </SettingRow>
      <SettingRow label="Delivery receipts">
        <ToggleRow label="Enabled" defaultOn />
      </SettingRow>
      <SettingRow label="SMS nudge">
        <ToggleRow label="Enabled" defaultOn />
      </SettingRow>
      <SettingRow label="Inactivity threshold (min)">
        <TextField value="30" />
      </SettingRow>
    </div>
  );
}
