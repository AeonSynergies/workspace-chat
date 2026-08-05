import { useState } from "react";
import type { ToggleRowProps } from "@/types";

export function ToggleRow({ label, defaultOn }: ToggleRowProps) {
  const [on, setOn] = useState(!!defaultOn);
  return (
    <button
      onClick={() => setOn((v) => !v)}
      className="w-full flex items-center justify-between py-1.5"
    >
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
