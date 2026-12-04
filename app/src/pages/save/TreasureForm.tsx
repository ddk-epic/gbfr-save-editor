import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ApplyButton, CONTROL, field } from "./form";

export function TreasureForm({
  initial,
  cap,
  applyLabel,
  onApply,
}: {
  initial: number;
  cap: number;
  /** Tooltip of the check button. */
  applyLabel: string | undefined;
  onApply: (count: number) => void;
}) {
  const { t } = useTranslation();
  const [text, setText] = useState(String(initial));
  const count = Number(text);
  const valid = /^\d+$/.test(text) && count <= cap;

  return (
    <div className="flex items-end gap-x-6">
      {field(
        t("columns.count"),
        <input
          type="number"
          className={CONTROL}
          min={0}
          max={cap}
          value={text}
          aria-invalid={!valid}
          onChange={(e) => setText(e.target.value)}
        />,
      )}
      <ApplyButton
        label={applyLabel}
        disabled={!valid}
        onClick={() => onApply(count)}
      />
    </div>
  );
}
