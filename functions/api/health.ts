interface HealthEnv {}
interface PagesContext<Env> { request: Request; env: Env }
export const onRequestGet = async (_context: PagesContext<HealthEnv>): Promise<Response> =>
  Response.json({ ok: true, service: 'RPH Smart API', version: '1.0.0' });
