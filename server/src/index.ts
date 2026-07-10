import { createServer } from "node:http";
import cors from "cors";
import express from "express";
// import { WebSocketServer } from "ws";
import NodeWebSocket, { WebSocketServer } from "ws";
import { setupRouter } from "./routes/setup.routes";
import { sessionRouter } from "./routes/session.routes";
import { isTerminalInputMessage, type ServerMessage } from "./types/websocket.types";

import { sessionService } from "./services/session.service";
import { terminalService } from "./services/terminal.service";
import { terminalRunner } from "./lib/terminalRunner";

const PORT = Number(process.env.PORT) || 3000;

const app = express();

app.use(
  cors({
    origin: true,
    credentials: true,
  }),
);
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api", setupRouter);
app.use("/api/sessions", sessionRouter);
app.use(
  (
    error: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  },
);

const httpServer = createServer(app);
const clientsBySession = new Map<string, Set<NodeWebSocket>>();
const wss = new WebSocketServer({
  server: httpServer,
  path: "/ws",
});
function sendJson(ws: NodeWebSocket, message: ServerMessage): void {
  if (ws.readyState === NodeWebSocket.OPEN) {
    ws.send(JSON.stringify(message));
  }
}

function broadcast(sessionId: string, message: ServerMessage): void {
  const clients = clientsBySession.get(sessionId);
  if (!clients) return;

  for (const client of clients) {
    sendJson(client, message);
  }
}

terminalRunner.on("output", (sessionId: string, content: string) => {
  void sessionService.recordOutput(sessionId, content);
  broadcast(sessionId, { type: "terminal_output", content });
});

terminalRunner.on("exit", (sessionId: string) => {
  void sessionService.closeSession(sessionId);
  broadcast(sessionId, { type: "session_closed" });
});

terminalRunner.on("error", (sessionId: string, error: Error) => {
  void sessionService.recordOutput(sessionId, error.message);
  void sessionService.closeSession(sessionId);
  broadcast(sessionId, {
    type: "terminal_output",
    content: `\n[terminal error] ${error.message}\n`,
  });
  broadcast(sessionId, { type: "session_closed" });
});
/**
 * WebSocket connections arrive at /ws?sessionId=<id>.
 * Students wire terminal I/O and broadcasting here.
 */
wss.on("connection", async(ws, request) => {
  const requestUrl = new URL(
    request.url ?? "/ws",
    `http://${request.headers.host ?? "localhost"}`,
  );
  const sessionId = requestUrl.searchParams.get("sessionId");

  if (!sessionId) {
    ws.close(1008, "Missing sessionId query parameter");
    return;
  }


  const session = await sessionService.getSession(sessionId);

  if (!session) {
    ws.close(1008, "Unknown session");
    return;
  }

  if (session.status === "CLOSED") {
    sendJson(ws, { type: "session_closed" });
    ws.close(1000, "Session closed");
    return;
  }

  let clients = clientsBySession.get(sessionId)
  if(!clients){
    clients = new Set<NodeWebSocket>();
    clientsBySession.set(sessionId, clients);
  }

  clients.add(ws);

  await terminalService.startTerminal(sessionId);
  ws.on("message", (_rawMessage) => {
    // Students implement terminal_input handling and terminal_output broadcasting.
    let data
    try {
      data = JSON.parse(_rawMessage.toString())

    } catch (error) {
      return
    }

    if (!isTerminalInputMessage(data)) {
      return;
    }

    void sessionService.recordInput(sessionId,data.content)
    
    try {
      void terminalService.sendCommand(sessionId,data.content)
  
    } catch (error) {
      console.log(error)
      sendJson(ws, {
        type: "terminal_output",
        content: `\n[terminal error] ${error}\n`,
      });
    }
  });

  ws.on("close", () => {
    // Students implement cleanup when the remote client disconnects.
    const activeClients = clientsBySession.get(sessionId);
    activeClients?.delete(ws);

    if (activeClients?.size === 0) {
      clientsBySession.delete(sessionId);
    }
  });
});

httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(`Backend listening on http://localhost:${PORT}`);
});
