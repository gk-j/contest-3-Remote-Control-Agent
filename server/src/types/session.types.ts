// export interface Session {
//   id: string;
//   createdAt: Date;
//   // closedAt: Date | null;
// }

export interface Session {
   id: string; createdAt: Date; projectId: string; status: "ACTIVE" | "CLOSED"; 
}

export interface CreateSessionResult {
  sessionId: string;
  url: string;
}
