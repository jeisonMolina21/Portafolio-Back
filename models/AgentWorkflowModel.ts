/**
 * @fileoverview Repositorio PostgreSQL de workflows, agentes IA y servicios del homeserver.
 */
import pool from '@/lib/db';

function parseArray<T>(val: unknown): T[] {
  if (Array.isArray(val)) return val as T[];
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function hydrateAgent(row: any) {
  if (!row) return null;
  return {
    ...row,
    nodes: parseArray<{ stage: string; title: string; sub: string }>(row.nodes),
    stats: parseArray<{ label: string; value: string }>(row.stats),
  };
}

export class AgentWorkflowModel {
  static async getAll(activeOnly = true) {
    const sql = activeOnly
      ? 'SELECT * FROM agent_workflows WHERE is_active = true ORDER BY sort_order ASC, id ASC'
      : 'SELECT * FROM agent_workflows ORDER BY sort_order ASC, id ASC';
    const [rows]: any = await pool.query(sql);
    return (rows || []).map(hydrateAgent);
  }

  static async getByKey(workflowKey: string) {
    const [rows]: any = await pool.query(
      'SELECT * FROM agent_workflows WHERE workflow_key = $1 LIMIT 1',
      [workflowKey]
    );
    return hydrateAgent(rows?.[0]);
  }

  static async upsert(data: any) {
    const [result]: any = await pool.query(
      `INSERT INTO agent_workflows (
        workflow_key, tab_label, title, summary, category, status, filename,
        latency, nodes, stats, payload, sort_order, is_active, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,$11,$12,$13,now())
      ON CONFLICT (workflow_key) DO UPDATE SET
        tab_label = EXCLUDED.tab_label,
        title = EXCLUDED.title,
        summary = EXCLUDED.summary,
        category = EXCLUDED.category,
        status = EXCLUDED.status,
        filename = EXCLUDED.filename,
        latency = EXCLUDED.latency,
        nodes = EXCLUDED.nodes,
        stats = EXCLUDED.stats,
        payload = EXCLUDED.payload,
        sort_order = EXCLUDED.sort_order,
        is_active = EXCLUDED.is_active,
        updated_at = now()
      RETURNING id`,
      [
        data.workflow_key,
        data.tab_label,
        data.title,
        data.summary,
        data.category ?? 'n8n',
        data.status ?? 'activo',
        data.filename,
        data.latency,
        JSON.stringify(data.nodes ?? []),
        JSON.stringify(data.stats ?? []),
        data.payload,
        data.sort_order ?? 0,
        data.is_active ?? true,
      ]
    );
    return result.insertId;
  }

  static async deleteByKey(workflowKey: string) {
    await pool.query('DELETE FROM agent_workflows WHERE workflow_key = $1', [workflowKey]);
  }
}
