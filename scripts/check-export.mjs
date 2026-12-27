// On Windows a segment can be exported as __next.foo/__PAGE__.txt while
// the browser requests __next.foo.__PAGE__.txt. Keep the original file.
import { constants, copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const out = fileURLToPath(new URL("../out/", import.meta.url));

const fonts = [
  "@fontsource/jetbrains-mono/LICENSE", "@fontsource/space-grotesk/LICENSE",
  "@fontsource/syncopate/LICENSE", "geist/LICENSE.txt",
];
const notices = fonts.map(file => file + "\n\n" +
  readFileSync(join(out, "..", "node_modules", file), "utf8"));
writeFileSync(join(out, "font-licenses.txt"), notices.join("\n\n"));

if (!readFileSync(join(out, "index.html")).length) throw new Error("Empty Atlas export");

for (const route of ["participant", "results"]) {
  const dir = join(out, route);
  const nested = join(dir, "__next." + route, "__PAGE__.txt");
  const flat = join(dir, "__next." + route + ".__PAGE__.txt");
  if (existsSync(nested) && !existsSync(flat)) {
    copyFileSync(nested, flat, constants.COPYFILE_EXCL);
    console.log("Added static navigation file for /" + route);
  }
  if (!existsSync(flat)) throw new Error("Missing page segment for " + route);
  if (existsSync(nested) && !readFileSync(flat).equals(readFileSync(nested))) {
    throw new Error("Conflicting navigation files for " + route);
  }
  for (const file of ["index.html", "index.txt"]) {
    if (!readFileSync(join(dir, file)).length) throw new Error(route + " has an empty " + file);
  }
}
