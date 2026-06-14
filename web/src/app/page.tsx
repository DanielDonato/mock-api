'use client';

import { useEffect, useState } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

interface MockRule {
  id: string;
  name: string;
  method: string;
  path: string;
  statusCode: number;
  responseBody: unknown;
  delay: number;
  isActive: boolean;
}

interface BodyField {
  id: string;
  key: string;
  value: string;
}

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

const emptyForm = {
  name: '',
  method: 'GET',
  path: '',
  statusCode: 200,
  delay: 0,
  isActive: true,
};

function newField(): BodyField {
  return { id: crypto.randomUUID(), key: '', value: '' };
}

function methodBadge(method: string) {
  return <span className={`badge badge-${method.toLowerCase()}`}>{method}</span>;
}

export default function Home() {
  const [rules, setRules] = useState<MockRule[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [bodyFields, setBodyFields] = useState<BodyField[]>([newField()]);
  const [tokens, setTokens] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function fetchRules() {
    const res = await fetch(`${API_URL}/rules`);
    if (res.ok) setRules(await res.json());
  }

  async function fetchTokens() {
    const res = await fetch(`${API_URL}/tokens`);
    if (res.ok) setTokens(await res.json());
  }

  useEffect(() => {
    fetchRules();
    fetchTokens();
  }, []);

  function addField() {
    setBodyFields((prev) => [...prev, newField()]);
  }

  function removeField(id: string) {
    setBodyFields((prev) => prev.filter((f) => f.id !== id));
  }

  function updateField(id: string, part: 'key' | 'value', val: string) {
    setBodyFields((prev) => prev.map((f) => (f.id === id ? { ...f, [part]: val } : f)));
  }

  function buildResponseBody(): Record<string, string> {
    const obj: Record<string, string> = {};
    for (const field of bodyFields) {
      if (field.key.trim()) obj[field.key.trim()] = field.value;
    }
    return obj;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    const res = await fetch(`${API_URL}/rules`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, responseBody: buildResponseBody() }),
    });
    setSaving(false);
    if (res.ok) {
      setForm(emptyForm);
      setBodyFields([newField()]);
      fetchRules();
    } else {
      setError('Failed to create rule');
    }
  }

  async function handleDelete(id: string) {
    await fetch(`${API_URL}/rules/${id}`, { method: 'DELETE' });
    fetchRules();
  }

  async function handleToggle(rule: MockRule) {
    await fetch(`${API_URL}/rules/${rule.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !rule.isActive }),
    });
    fetchRules();
  }

  return (
    <div className="container">
      <h1>API Mock Platform</h1>

      <div className="card">
        <h2>New Rule</h2>
        <form onSubmit={handleSubmit} style={{ marginTop: '1rem' }}>
          <div className="form-row">
            <div className="form-group">
              <label>Name</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Get users" />
            </div>
            <div className="form-group">
              <label>Method</label>
              <select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
                {METHODS.map((m) => <option key={m}>{m}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Path</label>
              <input required value={form.path} onChange={(e) => setForm({ ...form, path: e.target.value })} placeholder="/api/users" />
            </div>
            <div className="form-group" style={{ maxWidth: 100 }}>
              <label>Status</label>
              <input type="number" value={form.statusCode} onChange={(e) => setForm({ ...form, statusCode: Number(e.target.value) })} />
            </div>
            <div className="form-group" style={{ maxWidth: 100 }}>
              <label>Delay (ms)</label>
              <input type="number" value={form.delay} onChange={(e) => setForm({ ...form, delay: Number(e.target.value) })} />
            </div>
          </div>

          <div className="form-group">
            <div className="body-builder-header">
              <label>Response Body</label>
              <button type="button" className="btn-ghost" onClick={addField}>+ Add field</button>
            </div>

            <datalist id="token-list">
              {tokens.map((t) => (
                <option key={t} value={`{{${t}}}`} />
              ))}
            </datalist>

            <div className="body-builder">
              {bodyFields.length === 0 ? (
                <p className="body-builder-empty">No fields — click "+ Add field" to start.</p>
              ) : (
                bodyFields.map((field) => (
                  <div key={field.id} className="body-field-row">
                    <input
                      className="field-key"
                      value={field.key}
                      onChange={(e) => updateField(field.id, 'key', e.target.value)}
                      placeholder="key"
                    />
                    <span className="field-sep">:</span>
                    <input
                      className="field-value"
                      list="token-list"
                      value={field.value}
                      onChange={(e) => updateField(field.id, 'value', e.target.value)}
                      placeholder="value or {{token}}"
                    />
                    <button
                      type="button"
                      className="btn-remove"
                      onClick={() => removeField(field.id)}
                      title="Remove field"
                    >×</button>
                  </div>
                ))
              )}
            </div>
          </div>

          {error && <p style={{ color: 'red', fontSize: '0.875rem', marginBottom: '0.5rem' }}>{error}</p>}
          <button className="btn-primary" type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Create Rule'}
          </button>
        </form>
      </div>

      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h2>Rules ({rules.length})</h2>
        {rules.length === 0 ? (
          <p style={{ marginTop: '1rem', color: '#64748b' }}>No rules yet. Create one above.</p>
        ) : (
          <table style={{ marginTop: '1rem' }}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Method</th>
                <th>Path</th>
                <th>Status</th>
                <th>Delay</th>
                <th>Active</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rules.map((r) => (
                <tr key={r.id} style={{ opacity: r.isActive ? 1 : 0.5 }}>
                  <td>{r.name}</td>
                  <td>{methodBadge(r.method)}</td>
                  <td><code>{r.path}</code></td>
                  <td>{r.statusCode}</td>
                  <td>{r.delay}ms</td>
                  <td><input type="checkbox" checked={r.isActive} onChange={() => handleToggle(r)} /></td>
                  <td><button className="btn-danger" onClick={() => handleDelete(r.id)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
