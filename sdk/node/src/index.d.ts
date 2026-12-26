export interface BrexalInitOptions {
  apiKey: string;
  endpoint?: string;
  environment?: "development" | "production";
  release?: string;
  branch?: string;
  commitSha?: string;
  batchSize?: number;
  flushIntervalMs?: number;
  timeoutMs?: number;
  maxRetries?: number;
  autoCapture?: boolean;
}

export interface CaptureContext {
  level?: "debug" | "info" | "warn" | "error";
  severity?: "low" | "medium" | "high" | "critical";
  statusCode?: number;
  url?: string;
  method?: string;
  route?: string;
  userId?: string;
  userEmail?: string;
  dbQuery?: string;
  extra?: Record<string, unknown>;
}

export function init(opts: BrexalInitOptions): unknown;
export function addBreadcrumb(category: string, message: string, data?: Record<string, unknown>): void;
export function setUser(user: { id?: string | null; email?: string | null }): void;
export function captureException(err: unknown, ctx?: CaptureContext): unknown;
export function flush(): Promise<void>;
export function uploadSourceMap(args: { release?: string; filename: string; mapContent: string | object }): Promise<unknown>;
export function expressRequestMiddleware(): (req: any, res: any, next: any) => void;
export function expressErrorHandler(): (err: any, req: any, res: any, next: any) => void;
