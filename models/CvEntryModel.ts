/**
 * @fileoverview Repositorio PostgreSQL de la tabla maestra `cv_entries`.
 * Guarda todas las secciones del CV en una sola tabla y ensambla tanto los
 * 3 CVs independientes por área (`fullstack`, `automation`, `cloud`) como el
 * CV unificado (`general`) que fusiona las tres áreas sin duplicados.
 */
import pool from '@/lib/db';

export type CvRoleKey = 'general' | 'fullstack' | 'automation' | 'cloud';
export type CvRoleScope = 'todos' | CvRoleKey;
export type CvSectionType =
  | 'contacto'
  | 'sobre_mi'
  | 'experiencia'
  | 'academico'
  | 'habilidad'
  | 'proyecto'
  | 'certificacion'
  | 'idioma';

export interface CvEntryRow {
  id: number;
  entry_key: string;
  role_scope: CvRoleScope;
  section_type: CvSectionType;
  title: string;
  organization: string | null;
  location: string | null;
  period_label: string | null;
  start_date: string | null;
  end_date: string | null;
  is_current: boolean;
  summary: string | null;
  highlights: string[];
  tags: string[];
  url: string | null;
  sort_order: number;
  is_active: boolean;
}

const ROLE_META: Record<CvRoleKey, { label: string; file: string; downloadName: string }> = {
  general: {
    label: 'Integral',
    file: '/cv-general.pdf',
    downloadName: 'CV_Jeison_Molina_Integral.pdf',
  },
  fullstack: {
    label: 'Fullstack',
    file: '/cv-fullstack.pdf',
    downloadName: 'CV_Jeison_Molina_Fullstack.pdf',
  },
  automation: {
    label: 'IA y n8n',
    file: '/cv-automation.pdf',
    downloadName: 'CV_Jeison_Molina_Automation.pdf',
  },
  cloud: {
    label: 'CloudOps',
    file: '/cv-helpdesk.pdf',
    downloadName: 'CV_Jeison_Molina_Soporte_CloudOps.pdf',
  },
};

function parseStringArray(val: unknown): string[] {
  if (Array.isArray(val)) return val.map(String);
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function normalizeDate(val: unknown): string | null {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  return String(val).slice(0, 10);
}

function hydrateEntry(row: any): CvEntryRow {
  return {
    ...row,
    start_date: normalizeDate(row.start_date),
    end_date: normalizeDate(row.end_date),
    highlights: parseStringArray(row.highlights),
    tags: parseStringArray(row.tags),
  };
}

/**
 * Fusiona experiencias de las 3 áreas agrupando por empresa/periodo sin duplicar viñetas.
 */
function mergeExperiencesForGeneral(entries: CvEntryRow[]) {
  const ordered = entries
    .filter((e) => e.section_type === 'experiencia')
    .sort((a, b) => {
      const dateA = String(a.start_date || '');
      const dateB = String(b.start_date || '');
      if (dateA !== dateB) return dateB.localeCompare(dateA);
      return a.sort_order - b.sort_order;
    });

  const grouped = new Map<
    string,
    {
      role: string;
      company: string;
      period: string;
      highlights: string[];
      seen: Set<string>;
      sortKey: number;
    }
  >();

  const limitPerArea = 2;
  const countByOrgArea = new Map<string, number>();
  // Evita repetir en CV Integral dos viñetas de distinta área que cubren el mismo logro (-70% M365 o Ubuntu/Tunnel)
  const bulletTopic = (text: string): string | null => {
    const t = text.toLowerCase();
    if (t.includes('70%') && (t.includes('500') || t.includes('m365') || t.includes('microsoft 365'))) return 'horizonte-m365-70';
    if (t.includes('ubuntu') && t.includes('cloudflare tunnel') && t.includes('ollama')) return 'freelance-ubuntu-tunnel';
    return null;
  };
  const seenTopics = new Set<string>();

  for (const row of ordered) {
    const key = `${row.organization || ''}|${row.period_label || ''}`;
    if (!grouped.has(key)) {
      const roleTitle =
        row.organization === 'Fundación Universitaria Horizonte'
          ? 'Auxiliar de Tecnología'
          : row.organization === 'Freelance'
            ? 'Desarrollador Fullstack y Automatización'
            : 'Técnico de Soporte';
      grouped.set(key, {
        role: roleTitle,
        company: [row.organization, row.location].filter(Boolean).join(' · '),
        period: row.period_label || '',
        highlights: [],
        seen: new Set<string>(),
        sortKey: row.sort_order,
      });
    }
    const bucket = grouped.get(key)!;
    const areaKey = `${key}|${row.role_scope}`;
    let added = countByOrgArea.get(areaKey) || 0;
    for (const h of row.highlights) {
      const topic = bulletTopic(h);
      if (topic && seenTopics.has(topic)) continue;
      if (!bucket.seen.has(h) && added < limitPerArea) {
        bucket.seen.add(h);
        if (topic) seenTopics.add(topic);
        bucket.highlights.push(h);
        added += 1;
      }
    }
    countByOrgArea.set(areaKey, added);
  }

  return Array.from(grouped.values())
    .sort((a, b) => a.sortKey - b.sortKey)
    .map(({ role, company, period, highlights }) => ({ role, company, period, highlights }));
}

/**
 * Fusiona habilidades de las 3 áreas agrupando por categoría estándar y sin repetir tags.
 */
function mergeSkillsForGeneral(entries: CvEntryRow[]) {
  const skillRows = entries.filter((e) => e.section_type === 'habilidad');
  const mapGroupName = (title: string) => {
    const lower = title.toLowerCase();
    if (lower.includes('lenguaje')) return 'Lenguajes';
    if (lower.includes('web') || lower.includes('frontend') || lower.includes('backend') || lower.includes('devops')) return 'Desarrollo web';
    if (lower.includes('automat') || lower.includes('etl')) return 'Datos y automatización';
    return 'Soporte y servidores';
  };

  const order = ['Lenguajes', 'Desarrollo web', 'Datos y automatización', 'Soporte y servidores'];
  const buckets = new Map<string, string[]>();
  const seenGlobal = new Set<string>();
  const maxPerGroup = 8;

  const pushTag = (group: string, rawTag: string) => {
    const tag = rawTag.trim();
    if (!tag) return;
    const norm = tag.toLowerCase();
    if (!buckets.has(group)) buckets.set(group, []);
    const list = buckets.get(group)!;
    if (seenGlobal.has(norm) || list.length >= maxPerGroup) return;
    seenGlobal.add(norm);
    list.push(tag);
  };

  for (const row of skillRows) {
    const target = mapGroupName(row.title);
    row.tags.forEach((tag) => pushTag(target, tag));
  }

  return order
    .filter((name) => buckets.has(name))
    .map((group) => ({ group, items: buckets.get(group)!.join(', ') }));
}

/**
 * Fusiona proyectos de las 3 áreas en el CV Integral (web + automatización/IA + infraestructura),
 * evitando duplicar variantes del mismo sistema.
 */
function mergeProjectsForGeneral(entries: CvEntryRow[]) {
  const priorityKeys = [
    'proj_fs_marketify',
    'proj_fs_corecredential',
    'proj_fs_guamal',
    'proj_auto_kairos',
    'proj_auto_n8n',
    'proj_auto_concierge',
    'proj_auto_homeserver',
    'proj_cloud_homeserver',
  ];
  const rows = entries.filter((e) => e.section_type === 'proyecto');
  const byKey = new Map(rows.map((r) => [r.entry_key, r]));
  const ordered: CvEntryRow[] = [];

  for (const key of priorityKeys) {
    const found = byKey.get(key);
    if (found) ordered.push(found);
  }
  // Añade cualquier proyecto adicional activo creado posteriormente vía BD
  for (const row of rows.sort((a, b) => a.sort_order - b.sort_order)) {
    if (priorityKeys.includes(row.entry_key)) continue;
    ordered.push(row);
  }

  const seen = new Set<string>();
  const out: { name: string; stack: string; desc: string; url: string | null }[] = [];
  for (const row of ordered) {
    const lower = row.title.toLowerCase();
    const normalized =
      lower.includes('servidor') || lower.includes('homeserver')
        ? 'homeserver'
        : lower.includes('portafolio') || lower.includes('plataforma web y despliegue')
          ? 'portafolio'
          : lower;
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    out.push({
      name: row.title,
      stack: row.tags.slice(0, 4).join(', '),
      desc: row.summary || '',
      url: row.url || null,
    });
    if (out.length >= 8) break;
  }
  return out;
}

export class CvEntryModel {
  static async getAll(filters?: {
    role?: string | null;
    section?: string | null;
    activeOnly?: boolean;
  }): Promise<CvEntryRow[]> {
    const clauses: string[] = [];
    const params: any[] = [];

    if (filters?.activeOnly !== false) {
      clauses.push('is_active = true');
    }
    // role='general' devuelve todas las áreas para construir el CV integral unificado
    if (filters?.role && ['fullstack', 'automation', 'cloud'].includes(filters.role)) {
      params.push(filters.role);
      clauses.push(`(role_scope = 'todos' OR role_scope = $${params.length})`);
    }
    if (
      filters?.section &&
      [
        'contacto',
        'sobre_mi',
        'experiencia',
        'academico',
        'habilidad',
        'proyecto',
        'certificacion',
        'idioma',
      ].includes(filters.section)
    ) {
      params.push(filters.section);
      clauses.push(`section_type = $${params.length}`);
    }

    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const [rows]: any = await pool.query(
      `SELECT * FROM cv_entries ${where} ORDER BY section_type ASC, sort_order ASC, start_date DESC NULLS LAST, id ASC`,
      params
    );
    return (rows || []).map(hydrateEntry);
  }

  static async upsert(data: any) {
    const [res]: any = await pool.query(
      `INSERT INTO cv_entries (
        entry_key, role_scope, section_type, title, organization, location,
        period_label, start_date, end_date, is_current, summary, highlights,
        tags, url, sort_order, is_active, updated_at
      ) VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13::jsonb,$14,$15,$16,now()
      )
      ON CONFLICT (entry_key) DO UPDATE SET
        role_scope = EXCLUDED.role_scope,
        section_type = EXCLUDED.section_type,
        title = EXCLUDED.title,
        organization = EXCLUDED.organization,
        location = EXCLUDED.location,
        period_label = EXCLUDED.period_label,
        start_date = EXCLUDED.start_date,
        end_date = EXCLUDED.end_date,
        is_current = EXCLUDED.is_current,
        summary = EXCLUDED.summary,
        highlights = EXCLUDED.highlights,
        tags = EXCLUDED.tags,
        url = EXCLUDED.url,
        sort_order = EXCLUDED.sort_order,
        is_active = EXCLUDED.is_active,
        updated_at = now()
      RETURNING id`,
      [
        data.entry_key,
        data.role_scope ?? 'todos',
        data.section_type,
        data.title,
        data.organization ?? null,
        data.location ?? null,
        data.period_label ?? null,
        data.start_date ?? null,
        data.end_date ?? null,
        Boolean(data.is_current),
        data.summary ?? null,
        JSON.stringify(data.highlights ?? []),
        JSON.stringify(data.tags ?? []),
        data.url ?? null,
        data.sort_order ?? 0,
        data.is_active ?? true,
      ]
    );
    return res.insertId;
  }

  static async deleteByKey(entryKey: string) {
    await pool.query('DELETE FROM cv_entries WHERE entry_key = $1', [entryKey]);
  }

  /**
   * Ensambla los 4 documentos de CV (`general` unificado + `fullstack`, `automation`, `cloud`)
   * directamente a partir de las filas normalizadas de `cv_entries`.
   */
  static buildCvDocuments(entries: CvEntryRow[]) {
    const contact = entries.find((e) => e.section_type === 'contacto');
    const sharedEducationItems = entries
      .filter((e) => e.section_type === 'academico' && (e.role_scope === 'todos' || e.role_scope === 'general'))
      .sort((a, b) => a.sort_order - b.sort_order);
    const sharedLanguages = entries
      .filter((e) => e.section_type === 'idioma')
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((e) => ({ name: e.title, level: e.period_label || '' }));
    const sharedCertifications = entries
      .filter((e) => e.section_type === 'certificacion')
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((e) => ({
        title: e.title,
        organization: e.organization || '',
        period_label: e.period_label || '',
        url: e.url || null,
      }));

    const roles: CvRoleKey[] = ['general', 'fullstack', 'automation', 'cloud'];

    return roles.map((roleKey, idx) => {
      const meta = ROLE_META[roleKey];

      if (roleKey === 'general') {
        const about =
          entries.find((e) => e.section_type === 'sobre_mi' && e.role_scope === 'general') ||
          entries.find((e) => e.section_type === 'sobre_mi');
        return {
          role_key: 'general' as CvRoleKey,
          label: meta.label,
          headline:
            about?.title || 'Desarrollador Full Stack, Automatización IA (n8n) y CloudOps',
          location_line: contact?.summary || '',
          summary: about?.summary || '',
          file_url: about?.url || meta.file,
          download_name: meta.downloadName,
          experience: mergeExperiencesForGeneral(entries),
          skills: mergeSkillsForGeneral(entries),
          education: sharedEducationItems.map((e) => {
            const org = e.organization ? ` · ${e.organization}` : '';
            const period = e.period_label ? ` (${e.period_label})` : '';
            return `${e.title}${org}${period}`;
          }),
          educationItems: sharedEducationItems,
          languages: sharedLanguages,
          certifications: sharedCertifications,
          projects: mergeProjectsForGeneral(entries),
          sort_order: idx + 1,
        };
      }

      const scoped = entries.filter((e) => e.role_scope === 'todos' || e.role_scope === roleKey);
      const about =
        scoped.find((e) => e.section_type === 'sobre_mi' && e.role_scope === roleKey) ||
        scoped.find((e) => e.section_type === 'sobre_mi');
      const eduItems = scoped
        .filter((e) => e.section_type === 'academico')
        .sort((a, b) => a.sort_order - b.sort_order);

      return {
        role_key: roleKey,
        label: meta.label,
        headline: about?.title || meta.label,
        location_line: contact?.summary || '',
        summary: about?.summary || '',
        file_url: about?.url || meta.file,
        download_name: meta.downloadName,
        experience: scoped
          .filter((e) => e.section_type === 'experiencia')
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((e) => ({
            role: e.title,
            company: [e.organization, e.location].filter(Boolean).join(' · '),
            period: e.period_label || '',
            highlights: e.highlights,
          })),
        skills: scoped
          .filter((e) => e.section_type === 'habilidad')
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((e) => ({ group: e.title, items: e.tags.join(', ') })),
        education: eduItems.map((e) => {
          const org = e.organization ? ` · ${e.organization}` : '';
          const period = e.period_label ? ` (${e.period_label})` : '';
          return `${e.title}${org}${period}`;
        }),
        educationItems: eduItems,
        languages: sharedLanguages,
        certifications: sharedCertifications,
        projects: scoped
          .filter((e) => e.section_type === 'proyecto')
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((e) => ({
            name: e.title,
            stack: e.tags.join(', '),
            desc: e.summary || '',
            url: e.url || null,
          })),
        sort_order: idx + 1,
      };
    });
  }
}
