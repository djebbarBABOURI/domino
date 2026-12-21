// Point d'entrée WebSocket pour Vercel : réutilise la logique de serveur.js.
import { createServer } from "node:http";
import { WebSocketServer } from "ws";

import { handler } from "../serveur.js";

const server = createServer();
new WebSocketServer({ server }).on("connection", handler);

export default server;