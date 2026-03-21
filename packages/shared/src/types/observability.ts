export interface TraceContext {
  taskId: string;
  runId: string;
  stepId?: string;
  nodeName: string;
  skillName?: string;
  modelName?: string;
  promptVersion?: string;
}

export interface TraceHandle {
  end(output?: Record<string, unknown>): Promise<void>;
}

export interface Tracer {
  startSpan(name: string, context: TraceContext, input?: Record<string, unknown>): Promise<TraceHandle>;
  flush(): Promise<void>;
}
