import { sql } from "drizzle-orm";
import { int, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { defineRelations } from "drizzle-orm";

export const projects = sqliteTable('projects', {
  id: text('id').primaryKey().$defaultFn(()=>crypto.randomUUID()),
  name: text('name').notNull(),
  rootPath: text('rootPath').notNull(),
  createdAt: int('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export const sessions = sqliteTable('sessions', {
  id: text('id').primaryKey().$defaultFn(()=>crypto.randomUUID()),
  projectId: text('project_id').references(() => projects.id).notNull(),
  status: text('status', { enum: ["ACTIVE", "CLOSED"] }).notNull(),
  createdAt: int('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export const messages = sqliteTable('messages', {
  id: text('id').primaryKey().$defaultFn(()=>crypto.randomUUID()),
  sessionId: text('session_id').references(() => sessions.id).notNull(),
  role: text('role', { enum: ["USER", "SYSTEM"] }).notNull(),
  content: text('content').notNull(),
  createdAt: int('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});


export const relations = defineRelations(
  { sessions, projects, messages },
  (r) => ({
    sessions: {
      project: r.one.projects({
        from: r.sessions.projectId,
        to: r.projects.id,
      }),
      messages: r.many.messages({
        from: r.sessions.id,
        to: r.messages.sessionId,
      }),
    },
    messages: {
      session: r.one.sessions({
        from: r.messages.sessionId,
        to: r.sessions.id,
      }),
    },
  }),
);


