import { Router } from "express";
import { db } from "@/db/db";
import { sessions } from "@/db/schema";
import { sessionService } from "@/services/session.service";
import { terminalService } from "@/services/terminal.service";

export const setupRouter = Router();

setupRouter.post("/setup", async(_req, res,next) => {
  try {
    const session = await sessionService.createSession();
    await terminalService.startTerminal(session.sessionId);
    res.status(201).json(session);
  } catch (error) {
    console.log(error)
    next(error);
  }
});
