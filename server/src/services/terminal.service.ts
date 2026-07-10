import { terminalRunner } from "@/lib/terminalRunner";

export class TerminalService {
  async startTerminal(_sessionId: string): Promise<void> {
    terminalRunner.start(_sessionId)
  }

  async sendCommand(_sessionId: string, _command: string): Promise<void> {
    terminalRunner.send(_sessionId,_command)
  }

  async stopTerminal(_sessionId: string): Promise<void> {
    terminalRunner.stop(_sessionId)
  }
}

export const terminalService = new TerminalService();
