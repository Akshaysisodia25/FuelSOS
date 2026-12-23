import { createServer } from "node:http";
import { handle } from "./app.js";
const server = createServer(handle);
server.on("error", (error) => {
  console.error("FuelSOS could not start.", error.message);
  process.exit(1);
});
server.listen(4173, "127.0.0.1", () =>
  console.log("FuelSOS simulation running at http://127.0.0.1:4173"),
);
