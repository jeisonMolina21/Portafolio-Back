/**
 * @fileoverview Esquemas Zod de validación para todas las entidades del portafolio.
 */
import { z } from 'zod';

const RepoLinkSchema = z.object({
  label: z.string().min(1).max(60),
  url: z.string().url(),
});

const ProjectImageSchema = z.object({
  label: z.string().min(1).max(40),
  webp: z.string().min(1),
  fallback: z.string().min(1),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  alt: z.string().min(1).max(240),
  surface: z.enum(['dark', 'light', 'photo']).default('dark'),
});

export const MessageSchema = z.object({
  name: z.string().min(2, 'El nombre debe tener al menos 2 caracteres').max(100),
  phone: z.string().max(20).optional().nullable(),
  whatsapp: z.string().max(20).optional().nullable(),
  city: z.string().max(100).optional().nullable(),
  message: z.string().min(5, 'El mensaje debe tener al menos 5 caracteres').max(2000),
});

export const LoginSchema = z.object({
  username: z.string().min(3, 'El usuario es obligatorio'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
});

export const ProfileSchema = z.object({
  full_name: z.string().min(2),
  title_es: z.string().optional().nullable(),
  title_en: z.string().optional().nullable(),
  bio_es: z.string().optional().nullable(),
  bio_en: z.string().optional().nullable(),
  location: z.string().optional().nullable(),
  whatsapp: z.string().optional().nullable(),
  email: z.string().email().optional().nullable(),
  linkedin: z.string().url().optional().nullable(),
  github: z.string().url().optional().nullable(),
  image_url: z.string().optional().nullable(),
  cv_backend_url: z.string().optional().nullable(),
  cv_automation_url: z.string().optional().nullable(),
  cv_helpdesk_url: z.string().optional().nullable(),
  site_url: z.string().url().optional().nullable(),
  site_host: z.string().optional().nullable(),
  seo_title: z.string().optional().nullable(),
  seo_description: z.string().optional().nullable(),
  og_image_url: z.string().url().optional().nullable(),
});

export const ProjectSchema = z.object({
  slug: z
    .string()
    .regex(/^[a-z0-9-]+$/, 'El slug solo admite minúsculas, números y guiones')
    .optional()
    .nullable(),
  title: z.string().min(2),
  description: z.string().min(5),
  tagline: z.string().optional().nullable(),
  stack_line: z.string().optional().nullable(),
  year: z.string().max(10).optional().nullable(),
  featured: z.boolean().optional(),
  span: z.enum(['wide', 'narrow']).optional().nullable(),
  image_url: z.string().min(1),
  video_url: z.string().url().optional().nullable(),
  github_url: z.string().url().optional().nullable(),
  demo_url: z.string().url().optional().nullable(),
  tech_stack: z.string(),
  category: z.string().optional().nullable(),
  category_label: z.string().optional().nullable(),
  challenge: z.string().optional().nullable(),
  action: z.string().optional().nullable(),
  result: z.string().optional().nullable(),
  seo_title: z.string().optional().nullable(),
  seo_description: z.string().optional().nullable(),
  images: z.array(ProjectImageSchema).optional(),
  architecture_steps: z.array(z.string().min(1)).optional(),
  learnings: z.array(z.string().min(1)).optional(),
  technologies: z.array(z.string().min(1)).optional(),
  repos: z.array(RepoLinkSchema).optional(),
  sort_order: z.number().int().min(0).optional(),
  is_active: z.boolean().optional(),
});

export const SkillSchema = z.object({
  name: z.string().min(1),
  category: z.string().optional().nullable(),
  level: z.number().min(1).max(100).optional().nullable(),
});

export const ExperienceSchema = z.object({
  company: z.string().min(1),
  role: z.string().min(1),
  period: z.string().min(1),
  description: z.string(),
  skills: z.string().optional().nullable(),
  location: z.string().optional().nullable(),
  sort_order: z.number().int().min(0).optional(),
});

export const EducationSchema = z.object({
  institution: z.string().min(1),
  degree: z.string().min(1),
  period: z.string().min(1),
  description: z.string().optional().nullable(),
  sort_order: z.number().int().min(0).optional(),
});

export const AgentWorkflowSchema = z.object({
  workflow_key: z.string().regex(/^[a-z0-9_-]+$/).min(2).max(60),
  tab_label: z.string().min(1).max(40),
  title: z.string().min(2).max(120),
  summary: z.string().min(5).max(500),
  category: z.string().min(1).max(40).default('n8n'),
  status: z.enum(['activo', 'mantenimiento', 'borrador']).default('activo'),
  filename: z.string().min(1).max(140),
  latency: z.string().min(1).max(60),
  nodes: z.array(
    z.object({
      stage: z.string().min(1),
      title: z.string().min(1),
      sub: z.string().min(1),
    })
  ),
  stats: z.array(
    z.object({
      label: z.string().min(1),
      value: z.string().min(1),
    })
  ),
  payload: z.string().min(1),
  sort_order: z.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
});

export const ArchiveRepoSchema = z.object({
  name: z.string().min(1).max(80),
  summary: z.string().min(3).max(240),
  language: z.string().min(1).max(40),
  links: z.array(RepoLinkSchema).min(1),
  sort_order: z.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
});

export const PortfolioMetricSchema = z.object({
  metric_key: z.string().regex(/^[a-z0-9_-]+$/).min(2).max(60),
  value: z.string().min(1).max(30),
  label: z.string().min(2).max(120),
  sort_order: z.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
});

export const CvDocumentSchema = z.object({
  role_key: z.enum(['general', 'fullstack', 'automation', 'cloud']),
  label: z.string().min(1).max(40),
  headline: z.string().min(2).max(160),
  location_line: z.string().min(2).max(220),
  summary: z.string().min(10).max(1000),
  file_url: z.string().min(1),
  download_name: z.string().min(1).max(120),
  experience: z.array(
    z.object({
      role: z.string().min(1),
      company: z.string().min(1),
      period: z.string().min(1),
      highlights: z.array(z.string().min(1)),
    })
  ),
  skills: z.array(
    z.object({
      group: z.string().min(1),
      items: z.string().min(1),
    })
  ),
  education: z.array(z.string().min(1)),
  projects: z.array(
    z.object({
      name: z.string().min(1),
      stack: z.string().min(1),
      desc: z.string().min(1),
    })
  ),
  sort_order: z.number().int().min(0).default(0),
});

export const CvEntrySchema = z.object({
  entry_key: z.string().regex(/^[a-z0-9_-]+$/).min(2).max(100),
  role_scope: z.enum(['todos', 'general', 'fullstack', 'automation', 'cloud']).default('todos'),
  section_type: z.enum([
    'contacto',
    'sobre_mi',
    'experiencia',
    'academico',
    'habilidad',
    'proyecto',
    'certificacion',
    'idioma',
  ]),
  title: z.string().min(1).max(200),
  organization: z.string().max(180).optional().nullable(),
  location: z.string().max(120).optional().nullable(),
  period_label: z.string().max(80).optional().nullable(),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  is_current: z.boolean().default(false),
  summary: z.string().max(2000).optional().nullable(),
  highlights: z.array(z.string().min(1)).default([]),
  tags: z.array(z.string().min(1)).default([]),
  url: z.string().max(400).optional().nullable(),
  sort_order: z.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
});
