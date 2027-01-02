/**
 * @fileoverview Repositorio PostgreSQL de proyectos del portafolio con soporte completo
 * para slugs SEO, galería JSONB, arquitectura, aprendizajes y múltiples repositorios.
 */
import pool from '@/lib/db';

function parseJsonArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function hydrateProjectRow(row: any) {
  if (!row) return null;
  return {
    ...row,
    images: parseJsonArray(row.images),
    architecture_steps: parseJsonArray<string>(row.architecture_steps),
    learnings: parseJsonArray<string>(row.learnings),
    technologies: parseJsonArray<string>(row.technologies),
    repos: parseJsonArray<{ label: string; url: string }>(row.repos),
  };
}

export class ProjectModel {
  static async getAll(activeOnly = false) {
    const sql = activeOnly
      ? 'SELECT * FROM projects WHERE is_active = true ORDER BY sort_order ASC, id ASC'
      : 'SELECT * FROM projects ORDER BY sort_order ASC, created_at DESC';
    const [rows]: any = await pool.query(sql);
    return (rows || []).map(hydrateProjectRow);
  }

  static async getBySlug(slug: string) {
    const [rows]: any = await pool.query(
      'SELECT * FROM projects WHERE slug = $1 LIMIT 1',
      [slug]
    );
    return hydrateProjectRow(rows?.[0]);
  }

  static async getById(id: number) {
    const [rows]: any = await pool.query('SELECT * FROM projects WHERE id = $1 LIMIT 1', [id]);
    return hydrateProjectRow(rows?.[0]);
  }

  static async create(data: any) {
    const {
      slug,
      title,
      category,
      category_label,
      year,
      featured,
      span,
      description,
      tagline,
      stack_line,
      image_url,
      video_url,
      github_url,
      demo_url,
      tech_stack,
      challenge,
      action,
      result,
      seo_title,
      seo_description,
      images,
      architecture_steps,
      learnings,
      technologies,
      repos,
      sort_order,
      is_active,
    } = data;

    const [dbResult]: any = await pool.query(
      `INSERT INTO projects (
        slug, title, category, category_label, year, featured, span,
        description, tagline, stack_line, image_url, video_url, github_url, demo_url,
        tech_stack, challenge, action, result, seo_title, seo_description,
        images, architecture_steps, learnings, technologies, repos, sort_order, is_active
      ) VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,
        $21::jsonb,$22::jsonb,$23::jsonb,$24::jsonb,$25::jsonb,$26,$27
      ) RETURNING id`,
      [
        slug ?? null,
        title,
        category ?? 'fullstack',
        category_label ?? (category === 'automation' ? 'Automatización' : 'Fullstack'),
        year ?? '2026',
        Boolean(featured),
        span ?? null,
        description,
        tagline ?? description,
        stack_line ?? tech_stack,
        image_url,
        video_url ?? null,
        github_url ?? null,
        demo_url ?? null,
        tech_stack,
        challenge ?? null,
        action ?? null,
        result ?? null,
        seo_title ?? null,
        seo_description ?? null,
        JSON.stringify(images ?? []),
        JSON.stringify(architecture_steps ?? []),
        JSON.stringify(learnings ?? []),
        JSON.stringify(technologies ?? []),
        JSON.stringify(repos ?? []),
        sort_order ?? 0,
        is_active ?? true,
      ]
    );
    return dbResult.insertId;
  }

  static async delete(id: number) {
    await pool.query('DELETE FROM projects WHERE id = $1', [id]);
  }
}
