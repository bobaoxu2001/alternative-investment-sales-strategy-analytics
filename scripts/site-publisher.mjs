import { access, cp, mkdtemp, readFile, rename, rm } from "node:fs/promises";
import { basename, join } from "node:path";

// Build on the same volume as dist. A copy or validation failure leaves the
// previous site in place, and a failed rename can restore it from backup.
export async function buildSite(root) {
  const work = await mkdtemp(join(root, ".site-build-"));
  const staged = join(work, "next");
  const backup = join(work, "previous");
  const output = join(root, "dist");
  let keepBackup = false;
  try {
    await cp(join(root, "site"), staged, {
      recursive: true,
      filter: (src) => !basename(src).startsWith("."),
    });
    for (const name of ["index.html", "styles.css", "script.js"]) {
      await access(join(staged, name));
    }
    JSON.parse(await readFile(join(staged, "data", "summary_metrics.json"), "utf8"));

    try {
      await rename(output, backup);
      keepBackup = true;
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
    try {
      await rename(staged, output);
      keepBackup = false;
    } catch (error) {
      if (keepBackup) {
        await rename(backup, output);
        keepBackup = false;
      }
      throw error;
    }
  } finally {
    if (!keepBackup) await rm(work, { recursive: true, force: true });
  }
}
