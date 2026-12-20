// Sharing the project files as a ZIP and importing files, in the settings.

import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { BaseContext } from "@nand2tetris/components/stores/base.context.js";
import { type ReactNode, useContext, useState } from "react";
import { createPortal } from "react-dom";
import { pickFiles, share } from "../platform";
import {
  IMPORT_ACCEPT,
  type ImportPlan,
  planImport,
  writeImport,
  zipProjects,
} from "./project_files";

interface Result {
  text: ReactNode;
  /** Pages keep file contents, so they are reloaded after an import. */
  reload?: boolean;
}

export const SettingsFiles = () => {
  const { fs, localFsRoot } = useContext(BaseContext);
  const [plan, setPlan] = useState<ImportPlan>();
  // The chosen folder for each item without a target, by index.
  const [folders, setFolders] = useState<Record<number, string>>({});
  const [result, setResult] = useState<Result>();

  // With desktop storage, the files are on the user's disk already.
  if (localFsRoot) return null;

  const fail = (error: unknown) => {
    console.error(error);
    setResult({ text: error instanceof Error ? error.message : String(error) });
  };

  const targets = (plan: ImportPlan, chosen: Record<number, string>) =>
    plan.items.map(
      (item, i) =>
        item.target ?? (chosen[i] ? `${chosen[i]}/${item.name}` : undefined),
    );

  const write = async (plan: ImportPlan, chosen: Record<number, string>) => {
    setPlan(undefined);
    const files = targets(plan, chosen).flatMap((path, i) =>
      path ? [{ path, content: plan.items[i].content }] : [],
    );
    const failed = await writeImport(fs, files);
    const written = files.length - failed.length;
    const ignored = plan.ignored;
    setResult({
      reload: written > 0,
      text: (
        <>
          <p>
            <Trans>Imported files: {written}</Trans>
          </p>
          {ignored > 0 && (
            <p>
              <Trans>Ignored, not project files: {ignored}</Trans>
            </p>
          )}
          {failed.length > 0 && (
            <p>
              <Trans>Could not be saved:</Trans> {failed.join(", ")}
            </p>
          )}
        </>
      ),
    });
  };

  const importFiles = async () => {
    // Must stay the first await, to count as part of the click.
    const picked = await pickFiles(IMPORT_ACCEPT);
    if (picked.length === 0) return;
    const plan = await planImport(fs, picked);
    const mustAsk = plan.items.some(
      ({ target }) => target === undefined || plan.existing.has(target),
    );
    setFolders({});
    if (mustAsk) setPlan(plan);
    else await write(plan, {});
  };

  const shareZip = async () => {
    const data = await zipProjects(fs);
    const date = new Date().toISOString().slice(0, 10);
    await share({ name: `nand2tetris-${date}.zip`, data });
  };

  const paths = plan ? targets(plan, folders) : [];
  const overwrites = paths.some((path) => path && plan?.existing.has(path));

  return (
    <>
      <dt>
        <Trans>Backup</Trans>
      </dt>
      <dd>
        <button type="button" onClick={() => shareZip().catch(fail)}>
          <Trans>Share projects as ZIP</Trans>
        </button>
        <button type="button" onClick={() => importFiles().catch(fail)}>
          <Trans>Import files</Trans>
        </button>
        {/* Outside the settings dialog, so that they lie above it. */}
        {plan &&
          createPortal(
            <dialog open aria-label={t`Import files`}>
              <article>
                <header>
                  <Trans>Import files</Trans>
                </header>
                <ul>
                  {plan.items.map((item, i) => (
                    <li key={i}>
                      {item.target ?? item.name}
                      {item.folders && (
                        <select
                          aria-label={t`Folder for ${item.name}`}
                          value={folders[i] ?? ""}
                          onChange={(e) =>
                            setFolders({ ...folders, [i]: e.target.value })
                          }
                        >
                          <option value="">{t`Do not import`}</option>
                          {item.folders.map((folder) => (
                            <option key={folder} value={folder}>
                              {folder}
                            </option>
                          ))}
                        </select>
                      )}
                      {plan.existing.has(paths[i] ?? "") && (
                        <strong>
                          {" "}
                          <Trans>(replaces your file)</Trans>
                        </strong>
                      )}
                    </li>
                  ))}
                </ul>
                <div className="dialog-actions">
                  <button
                    type="button"
                    className="dialog-button"
                    disabled={!paths.some(Boolean)}
                    onClick={() => write(plan, folders).catch(fail)}
                  >
                    {overwrites ? (
                      <Trans>Overwrite</Trans>
                    ) : (
                      <Trans>Import</Trans>
                    )}
                  </button>
                  <button
                    type="button"
                    className="dialog-button secondary"
                    onClick={() => setPlan(undefined)}
                  >
                    <Trans>Cancel</Trans>
                  </button>
                </div>
              </article>
            </dialog>,
            document.body,
          )}

        {result &&
          createPortal(
            <dialog open>
              <article>
                {result.text}
                <button
                  type="button"
                  onClick={() => {
                    setResult(undefined);
                    if (result.reload) window.location.reload();
                  }}
                >
                  <Trans>Ok</Trans>
                </button>
              </article>
            </dialog>,
            document.body,
          )}
      </dd>
    </>
  );
};
