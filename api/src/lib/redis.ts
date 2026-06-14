import Redis from 'ioredis';

const QUEUE_KEY = 'rules:sync';

let publisher: Redis;

export function getRedisClient(): Redis {
  if (!publisher) {
    publisher = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379', 10),
    });
  }
  return publisher;
}

export type RuleEventAction = 'upsert' | 'delete';

export interface RuleEvent {
  action: RuleEventAction;
  rule: Record<string, unknown>;
}

export async function publishRuleEvent(event: RuleEvent): Promise<void> {
  await getRedisClient().lpush(QUEUE_KEY, JSON.stringify(event));
}
