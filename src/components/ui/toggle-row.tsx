import { useState } from "react";
import type { ToggleRowProps } from "@/types";

// Controlled when `checked`/`onChange` are passed (persisted settings
// screens); otherwise falls back to its original uncontrolled `defaultOn`
// state, unchanged from before, for the static demo panels.
export function ToggleRow({ label, defaultOn, checked, onChange }: ToggleRowProps) {
  const isControlled = checked !== undefined;
  const [uncontrolledOn, setUncontrolledOn] = useState(!!defaultOn);
  const on = isControlled ? checked : uncontrolledOn;

  const toggle = () => {
    if (isControlled) onChange?.(!on);
    else setUncontrolledOn((v) => !v);
  };

  return (
    <button onClick={toggle} className="w-full flex items-center justify-between py-1.5">
      <span className="text-[12px] text-text-1">{label}</span>
      <span
        className={`relative h-4 w-7 rounded-pill transition ${on ? "bg-primary" : "bg-border"}`}
      >
        <span
          className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all ${on ? "left-3.5" : "left-0.5"}`}
        />
      </span>
    </button>
  );
}
