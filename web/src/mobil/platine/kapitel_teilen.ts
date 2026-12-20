// „Kapitel teilen“: die Dateien eines Projektordners als ZIP. Die Einträge
// beginnen mit `projects/`, damit „Dateien importieren“ sie wieder einsortiert.
import type { FileSystem } from "@davidsouther/jiffies/fs.ts";
import { listFiles } from "@nand2tetris/components/stores/mirror.js";
import { newZip } from "../../shell/zip";

export async function zipKapitel(
  fs: FileSystem,
  projekt: string,
): Promise<Blob> {
  const zip = await newZip();
  for (const pfad of await listFiles(fs, `/projects/${projekt}`)) {
    if (pfad.includes("/.")) continue;
    zip.file(pfad.slice(1), await fs.readFile(pfad));
  }
  return zip.generateAsync({ type: "blob" });
}
