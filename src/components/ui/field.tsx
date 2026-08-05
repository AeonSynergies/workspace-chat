import type { FieldProps } from "@/types";

export function Field({ label, value }: FieldProps) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-text-3">{label}</span>
      <span className="text-text-1 font-medium truncate">{value}</span>
    </div>
  );
}
