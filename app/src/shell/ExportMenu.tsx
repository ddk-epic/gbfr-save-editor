import { parseSteamId } from "gbfr-save-editor";
import { Download } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { changeSteamId, download } from "../state/actions";
import { useSave } from "../state/save";
import { ToolbarButton } from "../ui/ToolbarButton";

export function ExportMenu() {
  const { t } = useTranslation();
  // Undefined while no save is open.
  const fileName = useSave((save) => save?.fileName);
  const edited = useSave((save) => save?.edited ?? false);
  const steamId = useSave((save) => save?.session.save.header.steamId);
  const loadedSteamId = useSave((save) => save?.loadedSteamId);
  const [open, setOpen] = useState(false);
  const [steamIdText, setSteamIdText] = useState("");
  if (open && fileName === undefined) setOpen(false);
  const shown = open && fileName !== undefined;
  const steamIdValid = parseSteamId(steamIdText) !== undefined;

  useEffect(() => {
    if (!shown) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shown]);

  const toggle = () => {
    if (!open) setSteamIdText(String(steamId ?? ""));
    setOpen(!open);
  };

  const editSteamId = (text: string) => {
    setSteamIdText(text);
    const id = parseSteamId(text);
    if (id !== undefined) changeSteamId(id);
  };

  return (
    <div className="relative">
      <ToolbarButton
        disabled={fileName === undefined}
        onClick={toggle}
        className={shown ? "bg-accent text-accent-foreground" : ""}
      >
        <Download size={13} /> {t("toolbar.export")}
      </ToolbarButton>
      {shown && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
          <div className="absolute top-full right-0 z-30 mt-1 w-[320px] space-y-3 rounded-sm border border-input bg-popover p-4 text-popover-foreground shadow-2xl">
            <p className="text-subtle-foreground">
              {t("export.description", { fileName })}
            </p>
            <label className="block space-y-1">
              <span>{t("export.steamId")}</span>
              <input
                value={steamIdText}
                placeholder={String(loadedSteamId ?? "")}
                inputMode="numeric"
                spellCheck={false}
                aria-invalid={!steamIdValid}
                onChange={(e) => editSteamId(e.target.value)}
                className="w-full rounded-sm border border-input bg-background px-1.5 py-0.5 font-mono text-foreground aria-invalid:border-destructive"
              />
              <span
                className={
                  steamIdValid
                    ? "block text-subtle-foreground"
                    : "block text-destructive"
                }
              >
                {t(
                  steamIdValid ? "export.steamIdHint" : "export.steamIdInvalid",
                )}
              </span>
            </label>
            <button
              disabled={!edited || !steamIdValid}
              onClick={() => {
                setOpen(false);
                download();
              }}
              className="flex items-center gap-1.5 rounded-sm border border-input px-3 py-1 hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50"
            >
              <Download size={13} /> {t("export.download")}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
