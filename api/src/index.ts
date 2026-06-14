import { config } from 'dotenv';
config({ path: '../../.env' });
import express from 'express';
import cors from 'cors';
import { connectScylla } from './lib/scylla';
import { rulesRouter } from './routes/rules';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/rules', rulesRouter);

connectScylla()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`API server listening on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to connect to ScyllaDB:', err);
    process.exit(1);
  });
