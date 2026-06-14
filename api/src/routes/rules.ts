import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { putRule, removeRule, RuleRecord } from '../lib/scylla';

export const rulesRouter = Router();

function toRuleRecord(rule: {
  id: string;
  name: string;
  method: string;
  path: string;
  statusCode: number;
  responseBody: unknown;
  responseHeaders: unknown;
  delay: number;
  isActive: boolean;
}): RuleRecord {
  return {
    id: rule.id,
    name: rule.name,
    method: rule.method,
    path: rule.path,
    statusCode: rule.statusCode,
    responseBody: rule.responseBody,
    responseHeaders: rule.responseHeaders as Record<string, string> | null,
    delay: rule.delay,
    isActive: rule.isActive,
  };
}

rulesRouter.get('/', async (_req: Request, res: Response) => {
  try {
    const rules = await prisma.mockRule.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(rules);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch rules' });
  }
});

rulesRouter.post('/', async (req: Request, res: Response) => {
  try {
    const rule = await prisma.mockRule.create({ data: req.body });
    await putRule(toRuleRecord(rule));
    res.status(201).json(rule);
  } catch (err) {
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
      await removeRule({ id: existing.id, path: existing.path, method: existing.method });
    }
    await putRule(toRuleRecord(rule));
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
    await removeRule({ id: rule.id, path: rule.path, method: rule.method });
    res.status(204).send();
  } catch (err) {
    res.status(400).json({ error: 'Failed to delete rule' });
  }
});
