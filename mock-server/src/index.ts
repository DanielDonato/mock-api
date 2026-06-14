import { config } from 'dotenv';
import express, { Request, Response } from 'express';
import { connectScylla } from './lib/scylla';
import { startRuleConsumer } from './lib/redis';
import { matchRule } from './matcher';
import { interpolate } from './lib/interpolate';

config();

const app = express();
const PORT = process.env.PORT || 5001;

app.use(express.json());

app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

app.all('*', async (req: Request, res: Response) => {
  const rule = await matchRule(req.method, req.path);

  if (!rule) {
    return res.status(404).json({ error: 'No matching mock rule found' });
  }

  if (rule.delay > 0) {
    await new Promise((resolve) => setTimeout(resolve, rule.delay));
  }

  if (rule.responseHeaders) {
    for (const [key, value] of Object.entries(rule.responseHeaders)) {
      res.setHeader(key, value);
    }
  }

  res.status(rule.statusCode).json(interpolate(rule.responseBody) ?? null);
});

connectScylla()
  .then(() => {
    startRuleConsumer();
    app.listen(PORT, () => {
      console.log(`Mock server listening on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to connect to ScyllaDB:', err);
    process.exit(1);
  });
