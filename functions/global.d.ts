type PagesFunction<Env = unknown> = (context: {
  request: Request;
  env: Env;
  params: Record<string, string>;
  waitUntil(promise: Promise<unknown>): void;
  next(input?: Request | { request?: Request }): Promise<Response>;
  data: unknown;
}) => Response | Promise<Response>;

declare module '*.css';
