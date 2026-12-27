import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildSite } from "./site-publisher.mjs";

test("build, refuse an incomplete replacement, and recover", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "sales-build-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const site = join(root, "site");
  await mkdir(join(site, "data"), { recursive: true });
  for (const name of ["index.html", "script.js", "styles.css", ".env", "data/.hidden"]) {
    await writeFile(join(site, name), "first");
  }
  const metrics = join(site, "data", "summary_metrics.json");
  await writeFile(metrics, "{}");
  await buildSite(root);
  const dist = join(root, "dist");
  assert.deepEqual((await readdir(dist)).sort(), ["data", "index.html", "script.js", "styles.css"]);
  assert.deepEqual(await readdir(join(dist, "data")), ["summary_metrics.json"]);

  await writeFile(join(site, "index.html"), "second");
  await writeFile(metrics, "{");
  await assert.rejects(buildSite(root), SyntaxError);
  assert.equal(await readFile(join(dist, "index.html"), "utf8"), "first");
  await writeFile(metrics, "{}");
  await buildSite(root);
  assert.equal(await readFile(join(dist, "index.html"), "utf8"), "second");
  assert.deepEqual((await readdir(root)).sort(), ["dist", "site"]);
});
