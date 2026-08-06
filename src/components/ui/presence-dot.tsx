import type { PresenceDotProps } from "@/types";

export function PresenceDot({ status, className = "" }: PresenceDotProps) {
  const color = status === "online" ? "bg-success" : status === "away" ? "bg-warning" : "bg-border";
  return <span className={`block h-2.5 w-2.5 rounded-full ${color} ${className}`} />;
}
