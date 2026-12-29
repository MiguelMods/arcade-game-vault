// Claude Touch This: runs eslint --fix on the file Claude just edited
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const filePath = JSON.parse(readFileSync(0, "utf8")).tool_input?.file_path;

if (!filePath || !/\.(jsx?|tsx?|mjs|cjs)$/.test(filePath)) process.exit(0);

// Skip files outside the project and the read-only prototype
const relativePath = path.relative(projectDir, path.resolve(filePath));
if (/^(\.\.|\.resources|node_modules)([\\/]|$)/.test(relativePath) || path.isAbsolute(relativePath)) {
  process.exit(0);
}

const eslintBin = path.join(projectDir, "node_modules/eslint/bin/eslint.js");
const result = spawnSync(process.execPath, [eslintBin, "--fix", relativePath], {
  cwd: projectDir,
  encoding: "utf8",
});

// Exit code 2 sends the remaining errors back to Claude
if (result.status !== 0) {
  console.error(result.stdout || result.stderr || String(result.error));
  process.exit(2);
}
