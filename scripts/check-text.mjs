// Fails when a tracked or new file contains text listed in .banned-text.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const skipped = new Set([".banned-text", "AGENTS.md"]);
const banned = readFileSync(".banned-text", "utf8").split(/\r?\n/).filter(Boolean);
const listed = execFileSync("git", [
  "ls-files",
  "-z",
  "--cached",
  "--others",
  "--exclude-standard",
]);
const files = listed
  .toString("utf8")
  .split("\0")
  .filter((file) => file && !skipped.has(file));
let found = 0;
for (const file of files) {
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    continue;
  }
  if (text.includes("\0")) continue;
  text.split(/\r?\n/).forEach((line, index) => {
    for (const item of banned.filter((entry) => line.includes(entry))) {
      found += 1;
      process.stderr.write(`${file}:${index + 1}: remove "${item}"\n`);
    }
  });
}
if (found > 0) {
  process.stderr.write(`${found} banned text found. Use a comma, a full stop or a new line.\n`);
  process.exit(1);
}
process.stdout.write("Text check passed.\n");
