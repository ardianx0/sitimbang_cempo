import { spawn } from "node:child_process";
import electron from "electron";
delete process.env.ELECTRON_RUN_AS_NODE;
const child = spawn(electron, ["."], { stdio: "inherit" });
child.once("exit", code => { process.exitCode = code ?? 1; });
