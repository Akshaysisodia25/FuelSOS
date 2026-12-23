import { createServer } from "node:http";
import { handle } from "./app.js";
createServer(handle).listen(4173, "127.0.0.1");
