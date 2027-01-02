/**
 * @fileoverview Repositorio PostgreSQL de métricas destacadas del portafolio.
 */
import pool from '@/lib/db';

export class PortfolioMetricModel {
  static async getAll(activeOnly = true) {
    const sql = activeOnly
      ? 'SELECT * FROM portfolio_metrics WHERE is_active = true ORDER BY sort_order ASC, id ASC'
      : 'SELECT * FROM portfolio_metrics ORDER BY sort_order ASC, id ASC';
    const [rows]: any = await pool.query(sql);
    return rows || [];
  }

  static async upsert(data: any) {
    const [result]: any = await pool.query(
      `INSERT INTO portfolio_metrics (metric_key, value, label, sort_order, is_active)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (metric_key) DO UPDATE SET
         value = EXCLUDED.value,
         label = EXCLUDED.label,
         sort_order = EXCLUDED.sort_order,
         is_active = EXCLUDED.is_active
       RETURNING id`,
      [data.metric_key, data.value, data.label, data.sort_order ?? 0, data.is_active ?? true]
    );
    return result.insertId;
  }

  static async delete(id: number) {
    await pool.query('DELETE FROM portfolio_metrics WHERE id = $1', [id]);
  }
}
