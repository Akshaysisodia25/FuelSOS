import { watch } from "node:fs";
import { execFile } from "node:child_process";
import "./server.js";
let timer;
let building = false;
let pending = false;
function rebuild() {
  if (building) {
    pending = true;
    return;
  }
  building = true;
  execFile(process.execPath, ["build.js"], (error, stdout, stderr) => {
    building = false;
    console.log(error ? stderr : "FuelSOS rebuilt. Refresh your browser.");
    if (pending) {
      pending = false;
      rebuild();
    }
  });
}
for (const path of ["src", "public"])
  watch(path, { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(rebuild, 150);
  });
