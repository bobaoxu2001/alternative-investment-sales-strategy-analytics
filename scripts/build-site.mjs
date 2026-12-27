import { fileURLToPath } from "node:url";
import { buildSite } from "./site-publisher.mjs";

await buildSite(fileURLToPath(new URL("../", import.meta.url)));
console.log("Built static site to dist/");
