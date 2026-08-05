import { Upload } from "lucide-react";
import { SettingRow, TextField } from "@/components/settings/SettingsFormControls";

export function WorkspaceSettings() {
  return (
    <div className="rounded-lg border bg-card divide-y">
      <div className="px-4">
        <SettingRow label="Workspace name">
          <TextField value="Acme Corp" />
        </SettingRow>
        <SettingRow label="Workspace URL">
          <TextField value="workspace.app/acme-corp" />
        </SettingRow>
        <SettingRow label="Logo" hint="Square PNG, 512×512 min.">
          <button className="rounded-md border px-3 py-1.5 text-[12px] hover:bg-surface flex items-center gap-1.5">
            <Upload className="h-3.5 w-3.5" /> Upload logo
          </button>
        </SettingRow>
        <SettingRow label="Description">
          <TextField value="" />
        </SettingRow>
      </div>
      <div className="px-4 py-3">
        <div className="text-[12px] font-semibold text-error uppercase tracking-wider">
          Danger zone
        </div>
        <div className="mt-2 flex items-center justify-between">
          <span className="text-[13px]">Delete workspace</span>
          <button className="rounded-md bg-error text-white px-3 py-1.5 text-[12px] font-medium hover:bg-error/90">
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
