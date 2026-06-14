import { Client } from 'cassandra-driver';

const contactPoints = (process.env.SCYLLA_CONTACT_POINTS || 'localhost').split(',');
const port = parseInt(process.env.SCYLLA_PORT || '9042', 10);
const localDataCenter = process.env.SCYLLA_LOCAL_DC || 'datacenter1';

let client: Client;

export interface RuleRow {
  id: string;
  name: string;
  path: string;
  status_code: number;
  response_body: string | null;
  response_headers: string | null;
  delay: number;
  is_active: boolean;
}

function pathPrefix(path: string): string {
  const first = path.split('/').filter(Boolean)[0] ?? '';
  return first.startsWith(':') ? '' : first;
}

export async function connectScylla(retries = 10, delayMs = 3000): Promise<void> {
  client = new Client({ contactPoints, localDataCenter, protocolOptions: { port } });

  for (let i = 0; i < retries; i++) {
    try {
      await client.connect();
      await client.execute(
        `CREATE KEYSPACE IF NOT EXISTS mock
         WITH replication = {'class': 'SimpleStrategy', 'replication_factor': 1}`
      );
      await client.execute(
        `CREATE TABLE IF NOT EXISTS mock.rules (
           path_prefix      text,
           method           text,
           id               text,
           name             text,
           path             text,
           status_code      int,
           response_body    text,
           response_headers text,
           delay            int,
           is_active        boolean,
           PRIMARY KEY ((path_prefix, method), id)
         )`
      );
      console.log('Connected to ScyllaDB');
      return;
    } catch (err) {
      if (i === retries - 1) throw err;
      console.log(`ScyllaDB connection attempt ${i + 1}/${retries} failed, retrying in ${delayMs}ms…`);
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
}

export async function getRulesByPrefix(pathPrefix: string, method: string): Promise<RuleRow[]> {
  const result = await client.execute(
    `SELECT id, name, path, status_code, response_body, response_headers, delay, is_active
     FROM mock.rules
     WHERE path_prefix = ? AND method = ?`,
    [pathPrefix, method.toUpperCase()],
    { prepare: true }
  );
  return result.rows as unknown as RuleRow[];
}

export async function putRule(rule: {
  id: string;
  name: string;
  method: string;
  path: string;
  statusCode: number;
  responseBody: unknown;
  responseHeaders: Record<string, string> | null;
  delay: number;
  isActive: boolean;
}): Promise<void> {
  await client.execute(
    `INSERT INTO mock.rules
       (path_prefix, method, id, name, path, status_code, response_body, response_headers, delay, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      pathPrefix(rule.path),
      rule.method.toUpperCase(),
      rule.id,
      rule.name,
      rule.path,
      rule.statusCode,
      rule.responseBody !== undefined ? JSON.stringify(rule.responseBody) : null,
      rule.responseHeaders ? JSON.stringify(rule.responseHeaders) : null,
      rule.delay,
      rule.isActive,
    ],
    { prepare: true }
  );
}

export async function removeRule(rule: { id: string; path: string; method: string }): Promise<void> {
  await client.execute(
    'DELETE FROM mock.rules WHERE path_prefix = ? AND method = ? AND id = ?',
    [pathPrefix(rule.path), rule.method.toUpperCase(), rule.id],
    { prepare: true }
  );
}
