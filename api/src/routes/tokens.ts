import { Router } from 'express';
import { prisma } from '../lib/prisma';

export const tokensRouter = Router();

tokensRouter.get('/', async (_req, res) => {
  try {
    const tokens = await prisma.token.findMany({ orderBy: { name: 'asc' } });
    res.json(tokens.map((t) => t.name));
  } catch (err) {
    console.error('[GET /tokens] error:', err);
    res.status(500).json({ error: 'Failed to fetch tokens' });
  }
});
