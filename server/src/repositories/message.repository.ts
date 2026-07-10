import { db } from "@/db/db";
import type { MessageRecord } from "../types/message.types";
import { messages } from "@/db/schema";
import { eq } from "drizzle-orm";

export class MessageRepository {
  async create(
    _sessionId: string,
    _type: "USER" | "SYSTEM",
    _content: string,
  ): Promise<MessageRecord> {
    
    const [message] = await db.insert(messages).values({
      sessionId:_sessionId,
      role:_type,
      content:_content,
    }).returning()
    if(!message){
      throw new Error('message not created')
    }
    return message
  }

  async findBySessionId(_sessionId: string): Promise<MessageRecord[]> {
    const rows = await db.query.messages.findMany({
      where:{
        sessionId:_sessionId
      },
      orderBy:{
        createdAt:"asc"
      }
    })
    if(!rows){
      throw new Error("messages cannot be retrieved")
    }
    return rows
  }

  async deleteBySessionId(_sessionId: string): Promise<void> {
    db.delete(messages).where(eq(messages.sessionId,_sessionId))
  }
}

export const messageRepository = new MessageRepository();
