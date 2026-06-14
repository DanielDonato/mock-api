import express from 'express';
import cors from 'cors';
import { getRedisClient } from './lib/redis';
import { rulesRouter } from './routes/rules';
import { tokensRouter } from './routes/tokens';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/rules', rulesRouter);
app.use('/tokens', tokensRouter);

getRedisClient();

app.listen(PORT, () => {
  console.log(`API server listening on port ${PORT}`);
});
