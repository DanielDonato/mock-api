import { getRulesByPrefix, RuleRow } from './lib/scylla';

export interface MockRule {
  id: string;
  name: string;
  path: string;
  statusCode: number;
  responseBody: unknown;
  responseHeaders: Record<string, string> | null;
  delay: number;
}

function extractPrefix(path: string): string {
  return path.split('/').filter(Boolean)[0] ?? '';
}

function pathMatches(pattern: string, incoming: string): boolean {
  const regexStr = pattern
    .split(/:[^/]+/)
    .map((s) => s.replace(/[.+*?^${}()|[\]\\]/g, '\\$&'))
    .join('[^/]+')
    .replace(/\\\*/g, '.*');
  return new RegExp(`^${regexStr}$`).test(incoming);
}

function toMockRule(row: RuleRow): MockRule {
  return {
    id: row.id,
    name: row.name,
    path: row.path,
    statusCode: row.status_code,
    responseBody: row.response_body ? JSON.parse(row.response_body) : null,
    responseHeaders: row.response_headers ? JSON.parse(row.response_headers) : null,
    delay: row.delay,
  };
}

export async function matchRule(method: string, path: string): Promise<MockRule | null> {
  const prefix = extractPrefix(path);
  const rows = await getRulesByPrefix(prefix, method);
  const matched = rows.find((r) => r.is_active && pathMatches(r.path, path));
  return matched ? toMockRule(matched) : null;
}
