import type { JobDescriptor, JobResult, ToolDefinition, Logger } from '@pdforge/shared';

export interface HandlerContext {
  descriptor: JobDescriptor;
  tool: ToolDefinition;
  reportProgress: (pct: number) => Promise<void>;
  log: Logger;
}

export type Handler = (ctx: HandlerContext) => Promise<JobResult>;
