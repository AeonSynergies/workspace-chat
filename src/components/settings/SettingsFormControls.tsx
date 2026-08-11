import type { SettingRowProps, TextFieldProps, SelectFieldProps } from "@/types";

export function SettingRow({ label, hint, children }: SettingRowProps) {
  return (
    <div className="py-3 border-b last:border-0 grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-4 items-start">
      <div>
        <div className="text-[13px] font-medium">{label}</div>
        {hint && <div className="text-[11px] text-text-3 mt-0.5">{hint}</div>}
      </div>
      <div>{children}</div>
    </div>
  );
}

export function TextField({ value }: TextFieldProps) {
  return (
    <input
      defaultValue={value}
      className="w-full rounded-md border px-3 py-1.5 text-[13px] outline-none focus:border-primary"
    />
  );
}

export function Select({ value, options, onChange }: SelectFieldProps) {
  const className =
    "w-full rounded-md border px-3 py-1.5 text-[13px] outline-none focus:border-primary bg-card capitalize";
  if (onChange) {
    return (
      <select value={value} onChange={(e) => onChange(e.target.value)} className={className}>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    );
  }
  return (
    <select defaultValue={value} className={className}>
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  );
}
