import Redis from 'ioredis';
import { putRule, removeRule } from './scylla';

const QUEUE_KEY = 'rules:sync';

export function startRuleConsumer(): void {
  const consumer = new Redis({
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
  });

  (async () => {
    console.log('Redis rule consumer started');
    while (true) {
      try {
        const result = await consumer.brpop(QUEUE_KEY, 0);
        if (!result) continue;

        const event = JSON.parse(result[1]) as { action: string; rule: Record<string, unknown> };

        if (event.action === 'upsert') {
          const r = event.rule;
          await putRule({
            id: r.id as string,
            name: r.name as string,
            method: r.method as string,
            path: r.path as string,
            statusCode: r.statusCode as number,
            responseBody: r.responseBody,
            responseHeaders: r.responseHeaders as Record<string, string> | null,
            delay: r.delay as number,
            isActive: r.isActive as boolean,
          });
        } else if (event.action === 'delete') {
          const r = event.rule;
          await removeRule({
            id: r.id as string,
            path: r.path as string,
            method: r.method as string,
          });
        }
      } catch (err) {
        console.error('Rule consumer error:', err);
        await new Promise((r) => setTimeout(r, 1000));
      }
    }
  })();
}
