import { sessionService } from "@/services/session.service";
import { terminalService } from "@/services/terminal.service";
import { Router } from "express";

export const sessionRouter = Router();

sessionRouter.get("/:sessionId/messages", async(_req, res,next) => {
  try {
    const session = await sessionService.getSession(_req.params.sessionId);
    if (!session) {
      res.status(404).json({ error: "Session not found" });
      return;
    }

    const messages = await sessionService.getMessages(_req.params.sessionId);
    res.json(messages);
  } catch (error) {
    next(error);
  }
});

sessionRouter.post("/:sessionId/close", async(_req, res,next) => {
  try {
    const session = await sessionService.getSession(_req.params.sessionId);

    if (!session) {
      res.status(404).json({ error: "Session not found" });
      return;
    }

    await sessionService.closeSession(_req.params.sessionId);
    await terminalService.stopTerminal(_req.params.sessionId);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});
