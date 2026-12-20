import { isErr, Ok } from "@davidsouther/jiffies/result.ts";
import { Trans } from "@lingui/react/macro";
import { BaseContext } from "@nand2tetris/components/stores/base.context.js";
import { CHIP_PROJECTS, VM_PROJECTS } from "@nand2tetris/projects/base.js";
import { HDL } from "@nand2tetris/simulator/languages/hdl.js";
import { type ReactNode, useContext, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { PageContext } from "../Page.context";

type ChipProject = keyof typeof CHIP_PROJECTS;
type Kind = "chip" | "asm" | "vm" | "compiler";

const PROJECTS: { id: string; kind: Kind; title: ReactNode }[] = [
  { id: "01", kind: "chip", title: <Trans>Boolean Logic</Trans> },
  { id: "02", kind: "chip", title: <Trans>Boolean Arithmetic</Trans> },
  { id: "03", kind: "chip", title: <Trans>Memory</Trans> },
  { id: "04", kind: "asm", title: <Trans>Machine Language</Trans> },
  { id: "05", kind: "chip", title: <Trans>Computer Architecture</Trans> },
  { id: "06", kind: "asm", title: <Trans>Assembler</Trans> },
  { id: "07", kind: "vm", title: <Trans>Virtual Machine: Stack</Trans> },
  { id: "08", kind: "vm", title: <Trans>Virtual Machine: Control</Trans> },
  { id: "09", kind: "compiler", title: <Trans>High-Level Language</Trans> },
  { id: "10", kind: "compiler", title: <Trans>Compiler: Syntax</Trans> },
  {
    id: "11",
    kind: "compiler",
    title: <Trans>Compiler: Code Generation</Trans>,
  },
  { id: "12", kind: "compiler", title: <Trans>Operating System</Trans> },
];

/** A file to open: its label and, for assembly, its path below the project. */
interface ProjectFile {
  name: string;
  path: string;
}

/** Where the browser file system keeps the files of a project. */
function useProjectFolder() {
  const { localFsRoot } = useContext(BaseContext);
  return (id: string) => (localFsRoot ? `/${Number(id)}` : `/projects/${id}`);
}

/** Project 4 nests its files in folders, project 6 keeps them flat. */
function useAsmFiles(id: string) {
  const { fs } = useContext(BaseContext);
  const folderOf = useProjectFolder();
  const [files, setFiles] = useState<ProjectFile[]>([]);

  useEffect(() => {
    let active = true;
    const folder = folderOf(id);
    const list = async (dir: string): Promise<ProjectFile[]> => {
      const found: ProjectFile[] = [];
      for (const entry of await fs.scandir(dir)) {
        const path = `${dir}/${entry.name}`;
        if (entry.isDirectory()) {
          found.push(...(await list(path)));
        } else if (entry.name.endsWith(".asm")) {
          found.push({ name: entry.name, path });
        }
      }
      return found;
    };
    list(folder).then(
      (found) => active && setFiles(found),
      () => active && setFiles([]),
    );
    return () => {
      active = false;
    };
  }, [fs, id]);

  return files;
}

/**
 * Whether an earlier hardware project still has a chip without any parts. The
 * simulator runs the built-in chips either way, so this is only a note.
 */
function useUnbuiltChips(id: string) {
  const { fs } = useContext(BaseContext);
  const folderOf = useProjectFolder();
  const [unbuilt, setUnbuilt] = useState(false);

  useEffect(() => {
    let active = true;
    setUnbuilt(false);
    const check = async () => {
      for (const [project, chips] of Object.entries(CHIP_PROJECTS)) {
        if (project >= id) continue;
        for (const chip of chips) {
          const hdl = await fs
            .readFile(`${folderOf(project)}/${chip}.hdl`)
            .catch(() => "");
          const parsed = HDL.parse(hdl);
          if (isErr(parsed) || Ok(parsed).parts.length === 0) return true;
        }
      }
      return false;
    };
    check().then((result) => active && setUnbuilt(result));
    return () => {
      active = false;
    };
  }, [fs, id]);

  return unbuilt;
}

/** Room for the progress display, which has no logic yet. */
const ProgressSlot = () => <span className="progress-slot" aria-hidden />;

const FileList = ({
  files,
  onOpen,
}: {
  files: ProjectFile[];
  onOpen: (file: ProjectFile) => void;
}) => (
  <ul className="entry-list">
    {files.map((file) => (
      <li key={file.path}>
        <button type="button" className="outline" onClick={() => onOpen(file)}>
          <span>{file.name}</span>
          <ProgressSlot />
        </button>
      </li>
    ))}
  </ul>
);

const ProjectDetail = ({ id, kind }: { id: string; kind: Kind }) => {
  const { fs, setStatus, localFsRoot } = useContext(BaseContext);
  const { stores } = useContext(PageContext);
  const navigate = useNavigate();
  const folderOf = useProjectFolder();
  const asmFiles = useAsmFiles(id);
  const unbuilt = useUnbuiltChips(id);

  const open = async (tool: string, load: () => Promise<void>) => {
    setStatus("");
    try {
      await load();
      navigate(tool);
    } catch (e) {
      setStatus({ message: (e as Error).message, severity: "ERROR" });
    }
  };

  const openChip = ({ name }: ProjectFile) =>
    open("/chip", () =>
      stores.chip.actions.setProject(
        localFsRoot ? String(Number(id)) : id,
        name,
      ),
    );

  const openAsm = ({ name, path }: ProjectFile) =>
    open("/asm", async () => {
      await stores.asm.actions.loadAsm(path);
      stores.asm.dispatch.current({ action: "setTitle", payload: name });
    });

  const openVm = ({ name, path }: ProjectFile) =>
    open("/vm", async () => {
      await stores.vm.actions.load(path);
      const tst = `${path}/${name}VME.tst`;
      stores.vm.actions.loadTest(tst, await fs.readFile(tst));
    });

  const paths = (names: string[]) =>
    names.map((name) => ({ name, path: `${folderOf(id)}/${name}` }));

  switch (kind) {
    case "chip":
      return (
        <>
          {unbuilt && (
            <p className="hint">
              <Trans>
                Some chips from earlier projects are not built yet. The built-in
                versions run in their place.
              </Trans>
            </p>
          )}
          <FileList
            files={paths(CHIP_PROJECTS[id as ChipProject])}
            onOpen={openChip}
          />
        </>
      );
    case "asm":
      return <FileList files={asmFiles} onOpen={openAsm} />;
    case "vm":
      return (
        <FileList
          files={paths(VM_PROJECTS[id as keyof typeof VM_PROJECTS])}
          onOpen={openVm}
        />
      );
    case "compiler":
      return (
        <>
          <p>
            <Trans>This project has no files in the browser.</Trans>
          </p>
          <Link role="button" to="/compiler">
            <Trans>Open the Jack Compiler</Trans>
          </Link>
        </>
      );
  }
};

export const Projects = () => {
  const { setTool } = useContext(PageContext);
  const [params] = useSearchParams();
  const project = PROJECTS.find(({ id }) => id === params.get("p"));

  useEffect(() => {
    setTool(undefined);
  }, [setTool]);

  return (
    <div className="menu-page">
      {project ? (
        <>
          <Link className="back" to="/projects">
            ← <Trans>All projects</Trans>
          </Link>
          <h2>
            {project.id} {project.title}
          </h2>
          <ProjectDetail id={project.id} kind={project.kind} />
        </>
      ) : (
        <>
          <h2>
            <Trans>Projects</Trans>
          </h2>
          <ul className="entry-list">
            {PROJECTS.map(({ id, title }) => (
              <li key={id}>
                <Link role="button" className="outline" to={`?p=${id}`}>
                  <span>
                    {id} {title}
                  </span>
                  <ProgressSlot />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
};

export default Projects;
