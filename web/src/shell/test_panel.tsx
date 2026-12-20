import { isErr, unwrap } from "@davidsouther/jiffies/result.ts";
import { t } from "@lingui/core/macro";
import { Plural, Trans } from "@lingui/react/macro";
import { useDialog } from "@nand2tetris/components/dialog";
import { DiffTable } from "@nand2tetris/components/difftable.js";
import { loadTestFiles } from "@nand2tetris/components/file_utils";
import { useStateInitializer } from "@nand2tetris/components/react";
import { Runbar, RunSpeed } from "@nand2tetris/components/runbar.js";
import { BaseContext } from "@nand2tetris/components/stores/base.context.js";
import { progressStore } from "@nand2tetris/components/stores/progress.store.js";
import { Span } from "@nand2tetris/simulator/languages/base";
import { CMP } from "@nand2tetris/simulator/languages/cmp.js";
import { TST } from "@nand2tetris/simulator/languages/tst.js";
import { Timer } from "@nand2tetris/simulator/timer.js";
import {
  Dispatch,
  ReactNode,
  RefObject,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AppContext } from "../App.context";
import { Editor } from "./editor";
import { animationsOn, feedbackFor, signal } from "./feedback";
import "./feedback.scss";
import { isPath } from "./file_select";
import { Panel } from "./panel";
import { Dock } from "./segments";
import { Tab, TabList } from "./tabs";

const WARNING_KEY = "skipTestEditWarning";
const DIFF_TAB = 3;

export const TestPanel = ({
  runner: baseRunner,
  tst: [tst, setTst, tstHighlight],
  cmp: [cmp, setCmp],
  out: [out],
  tstName,
  setPath,
  disabled = false,
  defaultTst,
  defaultCmp,
  showName = false,
  showLoad = true,
  showClear = false,
  overrideTooltips,
  speed,
  onSpeedChange,
  prefix,
  docked = true,
  onResult,
}: {
  runner: RefObject<Timer | undefined>;
  tst: [string, Dispatch<string>, Span | undefined];
  cmp: [string, Dispatch<string>];
  out: [string, Dispatch<string>];
  tstName?: string;
  setPath?: Dispatch<string>;
  defaultTst?: string;
  defaultCmp?: string;
  showName?: boolean;
  showLoad?: boolean;
  showClear?: boolean;
  overrideTooltips?: { step?: string; run?: string };
  disabled?: boolean;
  speed?: RunSpeed;
  onSpeedChange?: (speed: number) => void;
  prefix?: ReactNode;
  /** Whether the phone layout shows these run controls in the dock. */
  docked?: boolean;
  /** A run turned green or diverged; a page that hides this panel shows it. */
  onResult?: () => void;
}) => {
  const { fs, setStatus } = useContext(BaseContext);
  const { filePicker, tracking } = useContext(AppContext);

  const [showHighlight, setShowHighlight] = useState(true);
  const runner = useRef<Timer | undefined>(undefined);
  useEffect(() => {
    runner.current = new (class ChipTimer extends Timer {
      async reset(): Promise<void> {
        await baseRunner.current?.reset();
        setShowHighlight(true);
        setPassedOut(undefined);
      }

      override finishFrame(): void {
        super.finishFrame();
        baseRunner.current?.finishFrame();
      }

      async tick(): Promise<boolean> {
        setShowHighlight(true);
        setPassedOut(undefined);
        return (await baseRunner.current?.tick()) ?? false;
      }

      toggle(): void {
        baseRunner.current?.toggle();
      }
    })();

    return () => {
      runner.current?.stop();
    };
  }, [baseRunner]);

  const setSelectedTestTab = useCallback(
    (tab: "tst" | "cmp" | "out" | "diff") => {
      tracking.trackEvent("tab", "change", tab);
    },
    [tracking],
  );

  const [skipWarning, setSkipWarning] = useState(false);
  const editDialog = useDialog();

  const onChange = (test: string) => {
    setTst(test);
    setShowHighlight(false);
  };

  const clear = () => {
    setTst(defaultTst ?? "");
    setCmp(defaultCmp ?? "");
  };

  const [name, setName] = useStateInitializer(tstName ?? "");

  const loadTest = useCallback(async () => {
    const file = await filePicker.selectAllowLocal({
      suffix: [".tst", ".cmp"],
    });
    if (isPath(file)) {
      const files = await loadTestFiles(fs, file.path);
      if (isErr(files)) {
        setStatus(`Failed to load test`);
        return;
      }
      setPath?.(file.path);
      setName(file.path.split("/").pop() ?? "");
      const { tst, cmp } = unwrap(files);
      setTst?.(tst);
      setCmp?.(cmp ?? "");
    } else {
      // File uploaded
      const selectedFiles = Array.isArray(file) ? file : [file];
      const tstFile = selectedFiles.find((f) => f.name.endsWith(".tst"));
      const cmpFile = selectedFiles.find((f) => f.name.endsWith(".cmp"));

      if (tstFile) {
        setTst?.(tstFile.content);
        setName(tstFile.name);
        setPath?.(tstFile.name);
      }
      if (cmpFile) {
        setCmp?.(cmpFile.content);
      }
    }
  }, [filePicker, setStatus, fs, setPath, setName, setTst, setCmp]);

  const outputLineCount = (out.match(/\n/g) ?? []).length;

  const [tab, setTab] = useState(0);

  // The output of the run that passed, which shows green.
  const [passedOut, setPassedOut] = useState<string>();
  const showResult = useCallback(() => {
    setTab(DIFF_TAB);
    onResult?.();
  }, [onResult]);
  const latestOut = useRef(out);
  latestOut.current = out;
  useEffect(() => {
    const subscription = progressStore(fs).events.subscribe((event) => {
      if (feedbackFor(event).animation !== "greenRows") return;
      setPassedOut(latestOut.current);
      showResult();
    });
    return () => subscription.unsubscribe();
  }, [fs, showResult]);

  const showDivergence = useCallback(() => {
    signal({ type: "testStep", diverged: true });
    showResult();
  }, [showResult]);

  const editWarning = (
    <dialog open={editDialog.isOpen}>
      <article>
        <header>
          <Trans>Warning</Trans>
        </header>
        <main>
          <p>
            <Trans>
              The test script can be edited during this IDE session. In the next
              session, the original script will be restored.
            </Trans>
            <br />
          </p>
          <div style={{ display: "flex", flexDirection: "row" }}>
            <input
              type="checkbox"
              checked={skipWarning}
              onChange={(e) => {
                setSkipWarning(e.target.checked);
              }}
            />
            <p>
              <Trans>Do not show this again</Trans>
            </p>
          </div>
          <p>
            <br />
          </p>
          <button
            onClick={() => {
              if (skipWarning) {
                localStorage.setItem(WARNING_KEY, "true");
              }
              editDialog.close();
            }}
          >
            <Trans>Ok</Trans>
          </button>
        </main>
      </article>
    </dialog>
  );

  return (
    <Panel
      className="_test_panel"
      header={
        <>
          <div>
            <Trans>Test</Trans>
            {showName && (name == "" ? ": Default" : `: ${name}`)}
          </div>
          {editWarning}
          <div className="flex-1">
            {runner.current && (
              <Dock show={docked}>
                <Runbar
                  prefix={
                    <>
                      {prefix}
                      {showClear && (
                        <button className="flex-0" onClick={clear}>
                          <Trans>Clear</Trans>
                        </button>
                      )}
                      {showLoad && (
                        <button
                          className="flex-0"
                          onClick={loadTest}
                          data-tooltip={t`Load a test script`}
                          data-placement="bottom"
                        >
                          📂
                        </button>
                      )}
                    </>
                  }
                  runner={runner.current}
                  outputLineCount={outputLineCount}
                  disabled={disabled}
                  overrideTooltips={overrideTooltips}
                  speed={speed}
                  onSpeedChange={onSpeedChange}
                />
              </Dock>
            )}
          </div>
        </>
      }
    >
      <TabList tabIndex={{ value: tab, set: setTab }}>
        <Tab title={t`Test Script`} onSelect={() => setSelectedTestTab("tst")}>
          <Editor
            value={tst}
            path={`${tstName ?? "test"}.tst`}
            onChange={onChange}
            grammar={TST.parser}
            language={"tst"}
            disabled={true}
            highlight={showHighlight ? tstHighlight : undefined}
          />
        </Tab>
        <Tab title={t`Compare File`} onSelect={() => setSelectedTestTab("cmp")}>
          <Editor
            value={cmp}
            path={`${tstName ?? "test"}.cmp`}
            onChange={setCmp}
            grammar={CMP.parser}
            language={"cmp"}
            lineNumberTransform={(_) => ""}
            disabled={true}
          />
        </Tab>
        <Tab title={t`Output File`} onSelect={() => setSelectedTestTab("out")}>
          {out == "" && (
            <p>
              <Trans>Execute test script to generate output.</Trans>
            </p>
          )}
          <Editor
            value={out}
            onChange={() => {
              return;
            }}
            language={"cmp"}
            path={`${tstName ?? "test"}.out`}
            disabled={true}
            lineNumberTransform={(_) => ""}
          />
        </Tab>
        <Tab title={t`Diff Table`} onSelect={() => setSelectedTestTab("diff")}>
          <DiffTable
            cmp={cmp}
            out={out}
            green={out !== "" && passedOut === out}
            stagger={animationsOn()}
            onDiverge={showDivergence}
            zeroState={
              <p>
                <Trans>Execute test script to compare output.</Trans>
              </p>
            }
            summary={(failures) => (
              <p>
                <Plural
                  value={failures}
                  one="# comparison failure. Expected on the left, actual on the right"
                  other="# comparison failures. Expected on the left, actual on the right"
                />
              </p>
            )}
          />
        </Tab>
      </TabList>
    </Panel>
  );
};
