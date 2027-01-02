/**
 * @fileoverview Repositorio PostgreSQL del índice público de repositorios en GitHub.
 */
import pool from '@/lib/db';

function parseLinks(val: unknown): { label: string; url: string }[] {
  if (Array.isArray(val)) return val as { label: string; url: string }[];
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

export class ArchiveRepoModel {
  static async getAll(activeOnly = true) {
    const sql = activeOnly
      ? 'SELECT * FROM archive_repos WHERE is_active = true ORDER BY sort_order ASC, id ASC'
      : 'SELECT * FROM archive_repos ORDER BY sort_order ASC, id ASC';
    const [rows]: any = await pool.query(sql);
    return (rows || []).map((row: any) => ({
      ...row,
      links: parseLinks(row.links),
    }));
  }

  static async upsert(data: any) {
    const [result]: any = await pool.query(
      `INSERT INTO archive_repos (name, summary, language, links, sort_order, is_active)
       VALUES ($1,$2,$3,$4::jsonb,$5,$6)
       ON CONFLICT (name) DO UPDATE SET
         summary = EXCLUDED.summary,
         language = EXCLUDED.language,
         links = EXCLUDED.links,
         sort_order = EXCLUDED.sort_order,
         is_active = EXCLUDED.is_active
       RETURNING id`,
      [
        data.name,
        data.summary,
        data.language,
        JSON.stringify(data.links ?? []),
        data.sort_order ?? 0,
        data.is_active ?? true,
      ]
    );
    return result.insertId;
  }

  static async delete(id: number) {
    await pool.query('DELETE FROM archive_repos WHERE id = $1', [id]);
  }
}
