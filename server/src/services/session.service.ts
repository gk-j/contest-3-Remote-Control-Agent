import { sessionRepository } from "@/repositories/session.repository";
import type { CreateSessionResult, Session } from "../types/session.types";
import { networkInterfaces } from "node:os";
import { messageRepository } from "@/repositories/message.repository";
import type { Message } from "@/types/message.types";

function getLanIp(): string | null {
  for (const iface of Object.values(networkInterfaces())) {
    if (!iface) continue;

    for (const config of iface) {
      if (config.family === "IPv4" && !config.internal) {
        return config.address;
      }
    }
  }

  return null;
}

function serializeMessage(message: {
  id: string;
  sessionId: string;
  role: "USER" | "SYSTEM";
  content: string;
  createdAt: Date;
}): Message {
  return {
    id: message.id,
    sessionId: message.sessionId,
    type: message.role === "USER" ? "input" : "output",
    content: message.content,
    createdAt: message.createdAt.toISOString(),
  };
}


export class SessionService {
  async createSession(): Promise<CreateSessionResult> {
    const session = await sessionRepository.create();
    const host = getLanIp() ?? "localhost";
    return({sessionId:session.id,url:`http://${host}:5173/session/${session.id}`})
  }

  async getSession(_sessionId: string): Promise<Session|null> {
    return sessionRepository.findById(_sessionId)
  }

  async closeSession(_sessionId: string): Promise<void> {
    sessionRepository.close(_sessionId)
  }

  async getMessages(sessionId: string): Promise<Message[]> {
    const messages = await messageRepository.findBySessionId(sessionId);
    return messages.map(serializeMessage);
  }

  async recordInput(sessionId: string, content: string): Promise<void> {
    await messageRepository.create(sessionId, "USER", content);
  }

  async recordOutput(sessionId: string, content: string): Promise<void> {
    await messageRepository.create(sessionId, "SYSTEM", content);
  }
}

export const sessionService = new SessionService();
