import { isOk, Ok } from "@davidsouther/jiffies/result.ts";
import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import {
  BUILTIN_CHIP_PROJECTS,
  CHIP_PROJECTS,
} from "@nand2tetris/projects/base.js";
import {
  getBuiltinChip,
  hasBuiltinChip,
} from "@nand2tetris/simulator/chip/builtins/index.js";
import { useEffect, useRef, useState } from "react";
import { HdlSignatures } from "../languages/hdl";

/**
 * The chips a project may use: the built in chips and the course chips of this
 * and earlier projects, followed by the user's own chips. In course order, and
 * never ranked by what might fit.
 */
export function allowedParts(project: string, current?: string): string[] {
  const number = Number.parseInt(project.replace(/\D/g, ""), 10);
  const course = (Object.keys(CHIP_PROJECTS) as (keyof typeof CHIP_PROJECTS)[])
    .filter((key) => Number.isNaN(number) || Number(key) <= number)
    .sort()
    .flatMap((key) => [...BUILTIN_CHIP_PROJECTS[key], ...CHIP_PROJECTS[key]]);
  // The HDL page registers the chips it finds in the project folder.
  const custom = Object.keys(HdlSignatures).filter(
    (name) => !hasBuiltinChip(name),
  );
  return [...course, ...custom].filter((name) => name !== current);
}

/** The chip's interface with every connection left empty. */
export async function partSignature(name: string): Promise<string> {
  if (!hasBuiltinChip(name)) return HdlSignatures[name];
  const result = await getBuiltinChip(name);
  if (!isOk(result)) return HdlSignatures[name];
  const chip = Ok(result);
  const pins = [...chip.ins.entries(), ...chip.outs.entries()];
  chip.remove();
  return `${name}(${pins.map((pin) => `${pin.name}= `).join(", ")});`;
}

export const PartPicker = ({
  parts,
  onPick,
  onClose,
}: {
  parts: string[];
  onPick: (signature: string) => void;
  onClose: () => void;
}) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  // Loaded up front, so picking inserts within the tap and iOS keeps the
  // keyboard open.
  const [signatures, setSignatures] = useState<Record<string, string>>({});

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all(
      parts.map(async (name) => [name, await partSignature(name)]),
    ).then((entries) => {
      if (active) setSignatures(Object.fromEntries(entries));
    });
    return () => {
      active = false;
    };
  }, [parts]);

  const needle = query.trim().toLowerCase();

  return (
    <dialog ref={dialog} className="PartPicker" onClose={onClose}>
      <article>
        <header>
          <button
            type="button"
            className="close"
            aria-label={t`Close`}
            onClick={() => dialog.current?.close()}
          />
          <Trans>Insert part</Trans>
        </header>
        <input
          type="search"
          aria-label={t`Search parts`}
          placeholder={t`Search parts`}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <ul>
          {parts
            .filter((name) => name.toLowerCase().includes(needle))
            .map((name) => (
              <li key={name}>
                <button
                  type="button"
                  className="secondary outline"
                  disabled={signatures[name] === undefined}
                  onClick={() => {
                    // Closing first: the page behind a modal cannot be
                    // focused, and iOS opens the keyboard only within the tap.
                    dialog.current?.close();
                    onPick(signatures[name]);
                  }}
                >
                  {name}
                </button>
              </li>
            ))}
        </ul>
      </article>
    </dialog>
  );
};
