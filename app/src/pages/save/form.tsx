import { Check } from "lucide-react";
import type { ReactNode } from "react";

/** Select and input classes, as tall as ApplyButton. */
export const CONTROL =
  "h-[calc(16px+0.5rem)] w-full rounded-sm border border-input bg-background px-1.5 text-foreground aria-invalid:border-destructive";

/** A control under its label. */
export const field = (label: ReactNode, control: ReactNode) => (
  <label className="flex min-w-0 flex-col gap-1 text-[14px]">
    <span className="text-[13px] tracking-wide text-subtle-foreground uppercase">
      {label}
    </span>
    {control}
  </label>
);

export function ApplyButton({
  label,
  disabled,
  onClick,
}: {
  label: string | undefined;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      title={label}
      aria-label={label}
      className="shrink-0 rounded-sm bg-primary p-1 text-primary-foreground enabled:hover:opacity-90 disabled:opacity-40"
    >
      <Check size={16} />
    </button>
  );
}
