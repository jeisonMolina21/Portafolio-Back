-- =============================================================================
-- Esquema PostgreSQL idempotente del portafolio de Jeison Molina
-- Compatible con ejecucion segura sobre la base existente (job_agent / portafolio).
-- Usa CREATE TABLE IF NOT EXISTS y ALTER TABLE ADD COLUMN IF NOT EXISTS para no
-- destruir usuarios, mensajes ni registros previos.
-- =============================================================================

-- 1. Usuarios administradores (panel legacy /admin)
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Mensajes de contacto
CREATE TABLE IF NOT EXISTS messages (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT,
  whatsapp TEXT,
  city TEXT,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Configuracion de perfil (id = 1 principal; filas opcionales por rol)
CREATE TABLE IF NOT EXISTS profile_settings (
  id SERIAL PRIMARY KEY,
  full_name TEXT NOT NULL,
  title_es TEXT,
  title_en TEXT,
  bio_es TEXT,
  bio_en TEXT,
  location TEXT,
  whatsapp TEXT,
  email TEXT,
  linkedin TEXT,
  github TEXT,
  image_url TEXT,
  headline_metric TEXT,
  metrics_json TEXT,
  cv_backend_url TEXT,
  cv_automation_url TEXT,
  cv_helpdesk_url TEXT,
  site_url TEXT,
  site_host TEXT,
  seo_title TEXT,
  seo_description TEXT,
  og_image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE profile_settings ADD COLUMN IF NOT EXISTS site_url TEXT;
ALTER TABLE profile_settings ADD COLUMN IF NOT EXISTS site_host TEXT;
ALTER TABLE profile_settings ADD COLUMN IF NOT EXISTS seo_title TEXT;
ALTER TABLE profile_settings ADD COLUMN IF NOT EXISTS seo_description TEXT;
ALTER TABLE profile_settings ADD COLUMN IF NOT EXISTS og_image_url TEXT;

-- 4. Proyectos con metadatos SEO, galeria JSONB, arquitectura y multiples repos
CREATE TABLE IF NOT EXISTS projects (
  id SERIAL PRIMARY KEY,
  slug TEXT,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'fullstack',
  category_label TEXT,
  year TEXT,
  featured BOOLEAN NOT NULL DEFAULT false,
  span TEXT,
  description TEXT NOT NULL,
  tagline TEXT,
  stack_line TEXT,
  challenge TEXT,
  action TEXT,
  result TEXT,
  impact TEXT,
  image_url TEXT,
  video_url TEXT,
  github_url TEXT,
  demo_url TEXT,
  tech_stack TEXT,
  seo_title TEXT,
  seo_description TEXT,
  images JSONB NOT NULL DEFAULT '[]'::jsonb,
  architecture_steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  learnings JSONB NOT NULL DEFAULT '[]'::jsonb,
  technologies JSONB NOT NULL DEFAULT '[]'::jsonb,
  repos JSONB NOT NULL DEFAULT '[]'::jsonb,
  lang TEXT NOT NULL DEFAULT 'es',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE projects ADD COLUMN IF NOT EXISTS slug TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS category_label TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS year TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS featured BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS span TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS tagline TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS stack_line TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS seo_title TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS seo_description TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS images JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS architecture_steps JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS learnings JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS technologies JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS repos JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS lang TEXT NOT NULL DEFAULT 'es';
ALTER TABLE projects ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

CREATE UNIQUE INDEX IF NOT EXISTS projects_slug_unique_idx
  ON projects (slug)
  WHERE slug IS NOT NULL;
CREATE INDEX IF NOT EXISTS projects_active_order_idx
  ON projects (sort_order, id)
  WHERE is_active = true;

-- 5. Experiencia laboral
CREATE TABLE IF NOT EXISTS experience (
  id SERIAL PRIMARY KEY,
  company TEXT NOT NULL,
  role TEXT NOT NULL,
  period TEXT NOT NULL,
  description TEXT,
  skills TEXT,
  location TEXT,
  lang TEXT NOT NULL DEFAULT 'es',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE experience ADD COLUMN IF NOT EXISTS location TEXT;
ALTER TABLE experience ADD COLUMN IF NOT EXISTS lang TEXT NOT NULL DEFAULT 'es';
ALTER TABLE experience ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE experience ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

CREATE UNIQUE INDEX IF NOT EXISTS experience_identity_idx
  ON experience (company, role, period);

-- 6. Formacion academica
CREATE TABLE IF NOT EXISTS education (
  id SERIAL PRIMARY KEY,
  institution TEXT NOT NULL,
  degree TEXT NOT NULL,
  period TEXT NOT NULL,
  description TEXT,
  lang TEXT NOT NULL DEFAULT 'es',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE education ADD COLUMN IF NOT EXISTS lang TEXT NOT NULL DEFAULT 'es';
ALTER TABLE education ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE education ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

CREATE UNIQUE INDEX IF NOT EXISTS education_identity_idx
  ON education (institution, degree);

-- 7. Habilidades tecnicas (faltaba en schema.sql legacy)
CREATE TABLE IF NOT EXISTS skills (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL DEFAULT 'General',
  level INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE skills ADD COLUMN IF NOT EXISTS level INTEGER;
CREATE UNIQUE INDEX IF NOT EXISTS skills_name_unique_idx ON skills (name);

-- 8. Reconocimientos
CREATE TABLE IF NOT EXISTS recognitions (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  entity TEXT,
  date TEXT,
  image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Metricas destacadas del portafolio
CREATE TABLE IF NOT EXISTS portfolio_metrics (
  id SERIAL PRIMARY KEY,
  metric_key TEXT NOT NULL UNIQUE,
  value TEXT NOT NULL,
  label TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. Workflows, agentes IA y servicios del homeserver
CREATE TABLE IF NOT EXISTS agent_workflows (
  id SERIAL PRIMARY KEY,
  workflow_key TEXT NOT NULL UNIQUE,
  tab_label TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'n8n',
  status TEXT NOT NULL DEFAULT 'activo',
  filename TEXT NOT NULL,
  latency TEXT NOT NULL,
  nodes JSONB NOT NULL DEFAULT '[]'::jsonb,
  stats JSONB NOT NULL DEFAULT '[]'::jsonb,
  payload TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS agent_workflows_active_order_idx
  ON agent_workflows (sort_order, id)
  WHERE is_active = true;

-- 11. Indice verificado de repositorios GitHub
CREATE TABLE IF NOT EXISTS archive_repos (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  summary TEXT NOT NULL,
  language TEXT NOT NULL,
  links JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12. Hojas de vida ATS de 1 pagina por perfil (compatibilidad / cache)
CREATE TABLE IF NOT EXISTS cv_documents (
  id SERIAL PRIMARY KEY,
  role_key TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  headline TEXT NOT NULL,
  location_line TEXT NOT NULL,
  summary TEXT NOT NULL,
  file_url TEXT NOT NULL,
  download_name TEXT NOT NULL,
  experience JSONB NOT NULL DEFAULT '[]'::jsonb,
  skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  education JSONB NOT NULL DEFAULT '[]'::jsonb,
  projects JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 13. Tabla maestra unificada del CV separada por area/seccion y perfil
-- Una sola tabla consultable/editable fila a fila (sobre_mi, experiencia por empresa/cargo,
-- academico por institucion/titulo, habilidades, proyectos, certificaciones, idiomas, contacto).
CREATE TABLE IF NOT EXISTS cv_entries (
  id SERIAL PRIMARY KEY,
  entry_key TEXT NOT NULL UNIQUE,
  role_scope TEXT NOT NULL DEFAULT 'todos'
    CHECK (role_scope IN ('todos', 'general', 'fullstack', 'automation', 'cloud')),
  section_type TEXT NOT NULL
    CHECK (section_type IN (
      'contacto',
      'sobre_mi',
      'experiencia',
      'academico',
      'habilidad',
      'proyecto',
      'certificacion',
      'idioma'
    )),
  title TEXT NOT NULL,
  organization TEXT,
  location TEXT,
  period_label TEXT,
  start_date DATE,
  end_date DATE,
  is_current BOOLEAN NOT NULL DEFAULT false,
  summary TEXT,
  highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Asegura que role_scope permita 'general' en bases ya creadas previamente
ALTER TABLE cv_entries DROP CONSTRAINT IF EXISTS cv_entries_role_scope_check;
ALTER TABLE cv_entries
  ADD CONSTRAINT cv_entries_role_scope_check
  CHECK (role_scope IN ('todos', 'general', 'fullstack', 'automation', 'cloud'));

CREATE INDEX IF NOT EXISTS cv_entries_active_query_idx
  ON cv_entries (role_scope, section_type, sort_order, start_date DESC NULLS LAST)
  WHERE is_active = true;

-- Vista de lectura ordenada en flujo natural de hoja de vida
CREATE OR REPLACE VIEW v_cv_completo AS
SELECT
  id,
  entry_key,
  role_scope,
  section_type,
  title,
  organization,
  location,
  period_label,
  start_date,
  end_date,
  is_current,
  summary,
  highlights,
  tags,
  url,
  sort_order,
  updated_at
FROM cv_entries
WHERE is_active = true
ORDER BY
  CASE section_type
    WHEN 'contacto' THEN 1
    WHEN 'sobre_mi' THEN 2
    WHEN 'experiencia' THEN 3
    WHEN 'academico' THEN 4
    WHEN 'habilidad' THEN 5
    WHEN 'proyecto' THEN 6
    WHEN 'certificacion' THEN 7
    WHEN 'idioma' THEN 8
    ELSE 99
  END,
  role_scope,
  sort_order,
  start_date DESC NULLS LAST;

-- 13. Almacén binario de imágenes y multimedia en PostgreSQL (sin archivos quemados en el front)
CREATE TABLE IF NOT EXISTS media_assets (
  id SERIAL PRIMARY KEY,
  asset_key TEXT NOT NULL UNIQUE
    CHECK (asset_key ~ '^[a-z0-9][a-z0-9._-]{0,127}$'),
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL
    CHECK (mime_type IN ('image/webp', 'image/jpeg', 'image/png', 'image/gif', 'video/mp4')),
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0),
  alt_text TEXT,
  sha256 TEXT NOT NULL,
  content BYTEA NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS media_assets_active_idx
  ON media_assets (asset_key)
  WHERE is_active = true;
