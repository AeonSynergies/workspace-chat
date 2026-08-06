import { SettingRow, Select } from "@/components/settings/SettingsFormControls";

export function RetentionSettings() {
  return (
    <div className="rounded-lg border bg-card px-4">
      <SettingRow label="Retention period" hint="Default 30 days · Maximum 1 year">
        <Select
          value="30 days"
          options={["7 days", "30 days", "90 days", "180 days", "1 year", "Custom"]}
        />
      </SettingRow>
      <div className="py-3 text-[12px] text-text-2 space-y-1">
        <div>
          <span className="font-medium">Applies to:</span> messages, SMS records, threads,
          attachments, audit log entries.
        </div>
        <div>
          <span className="font-medium">Does not delete:</span> contacts, member profiles, workspace
          settings.
        </div>
      </div>
    </div>
  );
}
