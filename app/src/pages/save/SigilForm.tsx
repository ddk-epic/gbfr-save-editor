import {
  SIGIL_LEVELS,
  sigilGem,
  sigilPrimaries,
  sigilSecondaries,
  type SigilRoll,
} from "gbfr-save-editor";
import { useState } from "react";
import { useGameText } from "../../i18n/game-text";
import { ApplyButton, CONTROL, field } from "./form";

const NUMERALS = ["", "I", "II", "III", "IV", "V"];

/** Level, primary and second trait of a sigil. */
export function SigilForm({
  initial,
  applyLabel,
  onApply,
}: {
  initial?: Partial<SigilRoll>;
  /** Tooltip of the check button. */
  applyLabel: string | undefined;
  onApply: (roll: SigilRoll) => void;
}) {
  const gt = useGameText();
  const [level, setLevel] = useState(initial?.level ?? 15);
  const [primary, setPrimary] = useState(initial?.primary ?? "");
  const [secondary, setSecondary] = useState(initial?.secondary ?? "");
  const levelValid = SIGIL_LEVELS.some((entry) => entry.level === level);
  const primaries = sigilPrimaries(level);
  const secondaries = primary ? sigilSecondaries(primary, level) : [];
  const valid =
    primary !== "" && sigilGem({ level, primary, secondary }) !== undefined;

  /** Drops a primary or second trait the new choice does not take. */
  const choose = (nextLevel: number, nextPrimary: string) => {
    const keep = sigilPrimaries(nextLevel).includes(nextPrimary);
    setLevel(nextLevel);
    setPrimary(keep ? nextPrimary : "");
    if (!keep || !sigilSecondaries(nextPrimary, nextLevel).includes(secondary))
      setSecondary("");
  };
  const traitName = (skill: string) => gt("trait", skill) ?? skill;

  return (
    <div className="flex items-end gap-x-6">
      {field(
        gt("ui", "level"),
        <select
          className={CONTROL}
          value={level}
          aria-invalid={!levelValid}
          onChange={(e) => choose(Number(e.target.value), primary)}
        >
          {!levelValid && (
            <option value={level} disabled>
              {gt("ui", "level")} {level}
            </option>
          )}
          {SIGIL_LEVELS.map((entry) => (
            <option key={entry.level} value={entry.level}>
              {gt("ui", "level")} {entry.level} {NUMERALS[entry.rarity]}
            </option>
          ))}
        </select>,
      )}
      <div className="grid grid-cols-2 gap-x-6">
        {field(
          `${gt("ui", "trait")} 1`,
          <select
            className={CONTROL}
            value={primary}
            aria-invalid={!primaries.includes(primary)}
            onChange={(e) => choose(level, e.target.value)}
          >
            <option value="" disabled>
              {gt("ui", "trait")} 1
            </option>
            {primary !== "" && !primaries.includes(primary) && (
              <option value={primary} disabled>
                {traitName(primary)}
              </option>
            )}
            {primaries.map((skill) => (
              <option key={skill} value={skill}>
                {traitName(skill)}
              </option>
            ))}
          </select>,
        )}
        {field(
          `${gt("ui", "trait")} 2`,
          <select
            className={CONTROL}
            value={secondary}
            disabled={primary === ""}
            aria-invalid={primary !== "" && !secondaries.includes(secondary)}
            onChange={(e) => setSecondary(e.target.value)}
          >
            <option value="" disabled={!secondaries.includes("")}>
              -
            </option>
            {secondary !== "" && !secondaries.includes(secondary) && (
              <option value={secondary} disabled>
                {traitName(secondary)}
              </option>
            )}
            {secondaries
              .filter((skill) => skill !== "")
              .map((skill) => (
                <option key={skill} value={skill}>
                  {traitName(skill)}
                </option>
              ))}
          </select>,
        )}
      </div>
      <ApplyButton
        label={applyLabel}
        disabled={!valid}
        onClick={() => onApply({ level, primary, secondary })}
      />
    </div>
  );
}
