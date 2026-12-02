import { readdir } from "node:fs/promises";
import { spawn } from "node:child_process";
import path from "node:path";

async function discover(folder: string): Promise<string[]> {
  const entries = await readdir(folder, { withFileTypes: true });
  const files = await Promise.all(entries.map(entry => {
    const name = path.join(folder, entry.name);
    return entry.isDirectory() ? discover(name) : Promise.resolve(name.endsWith(".test.ts") ? [name] : []);
  }));
  return files.flat();
}
const tests = await discover("tests/unit");
if (!tests.length) throw new Error("Chưa có kiểm thử đơn vị.");
const child = spawn(process.execPath, ["--import", "tsx", "--test", ...tests], { stdio: "inherit" });
child.once("exit", code => { process.exitCode = code ?? 1; });
child.once("error", error => { console.error(error); process.exitCode = 1; });
