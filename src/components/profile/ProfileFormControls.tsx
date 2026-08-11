import type { ProfileFormFieldProps } from "@/types";

// Small shared label+error wrapper for the react-hook-form fields across
// MyProfile/SecurityPrivacy — same visual language as settings/
// SettingsFormControls.tsx's SettingRow, just laid out label-above-input for
// this narrower overlay width instead of the two-column settings grid.
export function ProfileFormField({ label, error, children }: ProfileFormFieldProps) {
  return (
    <div>
      <div className="text-[11px] font-medium text-text-3 mb-1">{label}</div>
      {children}
      {error && <div className="text-[11px] text-error mt-1">{error}</div>}
    </div>
  );
}
