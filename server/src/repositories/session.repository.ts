import { db } from "@/db/db";
import type { Session } from "../types/session.types";
import { projects, sessions } from "@/db/schema";
import { PROJECT_DIR } from "@/utils/paths";
import { asc, eq } from "drizzle-orm";

const DEFAULT_PROJECT = "default_project"
export class SessionRepository {
  async ensureProject():Promise<string>{
    const [project] = await db.insert(projects).values({
      name:DEFAULT_PROJECT,
      rootPath:PROJECT_DIR
    }).returning()

    if (!project) {
      throw new Error("Project creation failed");
    }
    return project.id
  }
  async create(): Promise<Session> {
    const projectId = await this.ensureProject()
    const [session] = await db.insert(sessions).values({
      projectId:projectId,
      status:"ACTIVE"
    }).returning()
    if(!session){
      throw new Error("Session creation failed")
    }
    return session
  }

  async findById(_sessionId: string): Promise<Session | null> {
    const session = await db.query.sessions.findFirst({
      where:{
        id:_sessionId
      },
      orderBy:{
        createdAt:"asc"
      }
    })
    if(!session){
      throw new Error("No Session Found") 
    }

    return session
  }

  async close(_sessionId: string): Promise<void> {
    await db.update(sessions).set({status:"CLOSED"}).where(eq(sessions.id,_sessionId))
  }

  async listActive(): Promise<Session[]> {
    const sessions = await db.query.sessions.findMany({
      where:{
        status:"ACTIVE"
      }
    })
    if(!sessions){
      throw new Error()
    }
    return sessions
  }
}

export const sessionRepository = new SessionRepository();
