import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { publishRuleEvent } from '../lib/redis';

export const rulesRouter = Router();

rulesRouter.get('/', async (_req: Request, res: Response) => {
  try {
    const rules = await prisma.mockRule.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(rules);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch rules' });
  }
});

rulesRouter.post('/', async (req: Request, res: Response) => {
  console.log('[POST /rules] body:', JSON.stringify(req.body, null, 2));
  try {
    const rule = await prisma.mockRule.create({ data: req.body });
    await publishRuleEvent({ action: 'upsert', rule: rule as unknown as Record<string, unknown> });
    res.status(201).json(rule);
  } catch (err) {
    console.error('[POST /rules] error:', err);
    res.status(400).json({ error: 'Failed to create rule' });
  }
});

rulesRouter.get('/:id', async (req: Request, res: Response) => {
  try {
    const rule = await prisma.mockRule.findUnique({ where: { id: req.params.id } });
    if (!rule) return res.status(404).json({ error: 'Not found' });
    res.json(rule);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch rule' });
  }
});

rulesRouter.put('/:id', async (req: Request, res: Response) => {
  try {
    const existing = await prisma.mockRule.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Not found' });
    const rule = await prisma.mockRule.update({ where: { id: req.params.id }, data: req.body });
    if (existing.path !== rule.path || existing.method !== rule.method) {
      await publishRuleEvent({
        action: 'delete',
        rule: { id: existing.id, path: existing.path, method: existing.method },
      });
    }
    await publishRuleEvent({ action: 'upsert', rule: rule as unknown as Record<string, unknown> });
    res.json(rule);
  } catch (err) {
    res.status(400).json({ error: 'Failed to update rule' });
  }
});

rulesRouter.delete('/:id', async (req: Request, res: Response) => {
  try {
    const rule = await prisma.mockRule.findUnique({ where: { id: req.params.id } });
    if (!rule) return res.status(404).json({ error: 'Not found' });
    await prisma.mockRule.delete({ where: { id: req.params.id } });
    await publishRuleEvent({
      action: 'delete',
      rule: { id: rule.id, path: rule.path, method: rule.method },
    });
    res.status(204).send();
  } catch (err) {
    res.status(400).json({ error: 'Failed to delete rule' });
  }
});
