import { Smartphone, MessageSquare } from "lucide-react";
import type { ChannelToggleProps, Channel } from "@/types";

export function ChannelToggle({
  value,
  onChange,
  disabledChannel,
  size = "md",
}: ChannelToggleProps) {
  const pad = size === "sm" ? "px-2 py-1 text-[10px]" : "px-2.5 py-1 text-[11px]";
  const btn = (
    c: Channel,
    label: string,
    Icon: React.ComponentType<{ className?: string }>,
    activeBg: string,
  ) => {
    const isActive = value === c;
    const isDisabled = disabledChannel === c;
    return (
      <button
        onClick={() => !isDisabled && onChange(c)}
        disabled={isDisabled}
        className={`flex items-center gap-1 rounded-pill font-medium transition ${pad} ${
          isActive
            ? `${activeBg} text-white`
            : isDisabled
              ? "text-text-3/50 cursor-not-allowed"
              : "text-text-2 hover:text-text-1"
        }`}
      >
        <Icon className="h-3 w-3" />
        {label}
      </button>
    );
  };
  return (
    <div className="flex items-center gap-0.5 rounded-pill bg-surface border p-0.5">
      {btn("inapp", "In-App", Smartphone, "bg-primary")}
      {btn("sms", "SMS", MessageSquare, "bg-secondary")}
    </div>
  );
}
