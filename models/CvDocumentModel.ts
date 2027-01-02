/**
 * @fileoverview Repositorio PostgreSQL de hojas de vida ATS por perfil (`fullstack`, `automation`, `cloud`).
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

function hydrateCv(row: any) {
  if (!row) return null;
  return {
    ...row,
    experience: parseArray(row.experience),
    skills: parseArray(row.skills),
    education: parseArray(row.education),
    projects: parseArray(row.projects),
  };
}

export class CvDocumentModel {
  static async getAll() {
    const [rows]: any = await pool.query(
      'SELECT * FROM cv_documents ORDER BY sort_order ASC, id ASC'
    );
    return (rows || []).map(hydrateCv);
  }

  static async getByRole(roleKey: string) {
    const [rows]: any = await pool.query(
      'SELECT * FROM cv_documents WHERE role_key = $1 LIMIT 1',
      [roleKey]
    );
    return hydrateCv(rows?.[0]);
  }

  static async upsert(data: any) {
    const [result]: any = await pool.query(
      `INSERT INTO cv_documents (
        role_key, label, headline, location_line, summary, file_url, download_name,
        experience, skills, education, projects, sort_order, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9::jsonb,$10::jsonb,$11::jsonb,$12,now())
      ON CONFLICT (role_key) DO UPDATE SET
        label = EXCLUDED.label,
        headline = EXCLUDED.headline,
        location_line = EXCLUDED.location_line,
        summary = EXCLUDED.summary,
        file_url = EXCLUDED.file_url,
        download_name = EXCLUDED.download_name,
        experience = EXCLUDED.experience,
        skills = EXCLUDED.skills,
        education = EXCLUDED.education,
        projects = EXCLUDED.projects,
        sort_order = EXCLUDED.sort_order,
        updated_at = now()
      RETURNING id`,
      [
        data.role_key,
        data.label,
        data.headline,
        data.location_line,
        data.summary,
        data.file_url,
        data.download_name,
        JSON.stringify(data.experience ?? []),
        JSON.stringify(data.skills ?? []),
        JSON.stringify(data.education ?? []),
        JSON.stringify(data.projects ?? []),
        data.sort_order ?? 0,
      ]
    );
    return result.insertId;
  }
}
