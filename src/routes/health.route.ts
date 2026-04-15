import { FastifyInstance } from 'fastify';
import { supabase } from '../lib/supabase.js';

// FIX-4: Health check now includes a live DB ping so load balancers
// can detect DB-down scenarios and avoid routing traffic to a broken instance.
export async function healthRoute(app: FastifyInstance): Promise<void> {
  app.get('/health', async (_request, reply) => {
    let dbStatus: 'ok' | 'error' = 'ok';
    let dbLatencyMs: number | null = null;

    try {
      const start = Date.now();
      // Lightweight single-row read — avoids RPC which might not exist if migrations are pending
      const { error } = await supabase.from('tenants').select('id').limit(1);
      dbLatencyMs = Date.now() - start;
      if (error) dbStatus = 'error';
    } catch {
      dbStatus = 'error';
    }

    const status = dbStatus === 'ok' ? 'ok' : 'degraded';
    const code = dbStatus === 'ok' ? 200 : 503;

    return reply.code(code).send({
      status,
      timestamp: new Date().toISOString(),
      db: {
        status: dbStatus,
        latency_ms: dbLatencyMs
      }
    });
  });
}
