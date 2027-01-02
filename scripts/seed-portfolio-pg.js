/**
 * @fileoverview Migracion y seed idempotente de PostgreSQL para el portafolio.
 * Aplica `database/schema.pg.sql` y realiza UPSERT de datos verificados (perfil,
 * metricas, experiencia, formacion, skills, 5 proyectos reales con slugs SEO,
 * 4 workflows/servicios del homeserver, 7 repositorios y 3 CVs ATS de 1 pagina)
 * sin borrar usuarios, mensajes ni workflows adicionales creados via API.
 */
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

function createPgPool() {
  const url = process.env.DATABASE_URL || '';
  let host = process.env.DB_HOST || 'localhost';
  if (url) {
    try {
      host = new URL(url).hostname;
    } catch {
      // mantiene DB_HOST si la URL no es parseable
    }
  }
  const isLocal =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === 'n8n-postgres' ||
    host.startsWith('172.');
  const useSsl = process.env.DB_SSL !== 'false' && !isLocal;

  return new Pool(
    url
      ? { connectionString: url, ssl: useSsl ? { rejectUnauthorized: false } : false }
      : {
          host,
          port: parseInt(process.env.DB_PORT || '5432', 10),
          user: process.env.DB_USER,
          password: process.env.DB_PASSWORD,
          database: process.env.DB_NAME,
          ssl: useSsl ? { rejectUnauthorized: false } : false,
        }
  );
}

const PROFILE_SEED = {
  full_name: 'Jeison Molina',
  title_es: 'Desarrollador Fullstack, Automatización IA (n8n) y CloudOps',
  title_en: 'Fullstack Developer, AI Automation (n8n) & CloudOps',
  bio_es:
    'Software web con React 19, Astro y Fastify 5. Automatización ETL en Python, n8n e IA local en Bogotá.',
  bio_en:
    'Web software with React 19, Astro, and Fastify 5. Python ETL automation, n8n, and local AI in Bogotá.',
  location: 'Bogotá, Colombia',
  whatsapp: '+57 350 549 8014',
  email: 'andreyyeisonmg@gmail.com',
  linkedin: 'https://www.linkedin.com/in/jeison-molina12/',
  github: 'https://github.com/jeisonMolina21',
  image_url: '/api/media/profile-cutout.webp',
  cv_backend_url: '/cv-fullstack.pdf',
  cv_automation_url: '/cv-automation.pdf',
  cv_helpdesk_url: '/cv-helpdesk.pdf',
  site_url: 'https://portafolio.markivo.site',
  site_host: 'portafolio.markivo.site',
  seo_title: 'Jeison Molina | Fullstack, IA local y automatización n8n',
  seo_description:
    'Portafolio de Jeison Molina en Bogotá: aplicaciones con React 19, Astro y Fastify 5, automatización ETL en Python, n8n e IA local en Ollama.',
  og_image_url: '/api/media/og-image.jpg',
};

const METRICS_SEED = [
  { metric_key: 'monthly_hours_saved', value: '60h+', label: 'Ahorro mensual con automatización', sort_order: 1 },
  { metric_key: 'digital_id_users', value: '5.000+', label: 'Usuarios en carnetización digital', sort_order: 2 },
  { metric_key: 'daily_biometric_logs', value: '50K+', label: 'Marcas biométricas procesadas al día', sort_order: 3 },
];

const EXPERIENCE_SEED = [
  {
    company: 'Fundación Universitaria Horizonte · Bogotá',
    role: 'Auxiliar de Tecnología',
    period: 'Jul 2025 - Dic 2026',
    description:
      'Plataforma de carnets QR (+5.000 usuarios), ETL biométrico Kairós (+50.000 registros/día, 12 días/mes ahorrados), automatización M365 con Graph API (+500 cuentas, -70%) y soporte N1/N2 en ServiceNow/Jira (+100 tickets/mes, >95% SLA).',
    skills: 'React, Node.js, PostgreSQL, Python, Pandas, n8n, Microsoft Graph API, Entra ID (Azure AD), ServiceNow',
    location: 'Bogotá, Colombia',
    sort_order: 1,
  },
  {
    company: 'Freelance · Remoto',
    role: 'Desarrollador Fullstack y Automatización',
    period: 'Abr 2024 - Actualidad',
    description:
      'Plataformas Marketify (React, Fastify, Prisma), CoreCredential (Mercado Pago, CI/CD) y Guamal (Wompi cifrado, RBAC, chat IA en n8n), scripts Python/ETL e infraestructura Ubuntu/Docker publicada por Cloudflare Tunnel.',
    skills: 'React, Astro, Fastify, Prisma, TypeScript, Python, n8n, Ollama, Docker, Cloudflare Tunnel',
    location: 'Remoto',
    sort_order: 2,
  },
  {
    company: 'Gi Group · Bogotá',
    role: 'Técnico de Soporte',
    period: 'Oct 2023 - Mar 2024',
    description:
      'Soporte operativo, monitoreo de logs y respaldos de bases de datos, e integraciones Python/MySQL para Power BI (-50% tiempo de entrega, +30% estabilidad).',
    skills: 'Python, MySQL, ETL, Power BI, SQL, Logs, Backups',
    location: 'Bogotá, Colombia',
    sort_order: 3,
  },
];

const EDUCATION_SEED = [
  {
    institution: 'Corporación Unificada Nacional (CUN)',
    degree: 'Ingeniería de Sistemas (7mo semestre)',
    period: '2023 - 2027',
    description: 'Arquitectura de software, redes, bases de datos y seguridad informática.',
    sort_order: 1,
  },
  {
    institution: 'Servicio Nacional de Aprendizaje (SENA)',
    degree: 'Tecnólogo en Análisis y Desarrollo de Software',
    period: '2025 - 2027',
    description: 'Ciclo de vida del software, desarrollo web y modelado relacional.',
    sort_order: 2,
  },
];

const SKILLS_SEED = [
  ['TypeScript', 'Lenguajes'],
  ['JavaScript (ES6+)', 'Lenguajes'],
  ['Python', 'Lenguajes'],
  ['SQL', 'Lenguajes'],
  ['PowerShell', 'Lenguajes'],
  ['Bash', 'Lenguajes'],
  ['React 19', 'Frontend'],
  ['Astro 6/7', 'Frontend'],
  ['Next.js', 'Frontend'],
  ['Tailwind CSS 4', 'Frontend'],
  ['Node.js', 'Backend'],
  ['Fastify 5', 'Backend'],
  ['Express', 'Backend'],
  ['Prisma', 'Backend'],
  ['Sequelize', 'Backend'],
  ['Zod', 'Backend'],
  ['JWT & OAuth 2.0', 'Backend'],
  ['Swagger / OpenAPI', 'Backend'],
  ['Pandas', 'Datos y ETL'],
  ['NumPy', 'Datos y ETL'],
  ['PyInstaller', 'Datos y ETL'],
  ['Power BI', 'Datos y ETL'],
  ['n8n', 'Automatización e IA'],
  ['Ollama (Qwen 2.5, DeepSeek R1)', 'Automatización e IA'],
  ['Microsoft Graph API', 'Automatización e IA'],
  ['PostgreSQL', 'Datos y DevOps'],
  ['MySQL / MariaDB', 'Datos y DevOps'],
  ['SQLite', 'Datos y DevOps'],
  ['Redis', 'Datos y DevOps'],
  ['Docker Compose', 'Datos y DevOps'],
  ['Nginx', 'Datos y DevOps'],
  ['Ubuntu Server', 'Datos y DevOps'],
  ['Cloudflare Zero Trust', 'Datos y DevOps'],
  ['ServiceNow / Jira', 'Soporte TI'],
  ['Microsoft 365 / Entra ID (Azure AD)', 'Soporte TI'],
];

const PROJECTS_SEED = [
  {
    slug: 'marketify',
    title: 'Marketify',
    category: 'fullstack',
    category_label: 'Fullstack',
    year: '2026',
    featured: true,
    span: null,
    seo_title: 'Marketify: E-commerce React 19 y Fastify 5 | Jeison Molina',
    seo_description:
      'Caso de estudio de Marketify: e-commerce con React 19, TypeScript, Fastify 5, Prisma, SQLite, Zod, autenticación JWT/RBAC y documentación OpenAPI.',
    tagline: 'Plataforma e-commerce con React 19, API REST en Fastify 5, Prisma y documentación OpenAPI.',
    stack_line: 'TypeScript · React 19 · Fastify 5 · Prisma · SQLite · Zod · Swagger',
    description: 'Plataforma e-commerce con React 19, API REST en Fastify 5, Prisma y documentación OpenAPI.',
    challenge:
      'Unificar catálogo, carrito, autenticación por rol, cotizaciones y notificaciones webhook en una arquitectura tipada y extensible.',
    action:
      'Frontend React 19 + Vite desacoplado de un servidor Fastify 5 con JWT, Helmet, rate limit, validación Zod y Prisma ORM sobre SQLite.',
    result:
      '10 rutas REST documentadas en OpenAPI y motor de búsqueda preparado para escalar a proveedores federados.',
    image_url: '/api/media/marketify-hero.jpg',
    github_url: 'https://github.com/jeisonMolina21/Marketify',
    tech_stack: 'TypeScript, React 19, Vite 8, Fastify 5, Prisma 6, SQLite, Zod, Swagger UI',
    images: [
      {
        label: 'Tienda',
        webp: '/api/media/marketify-hero.webp',
        fallback: '/api/media/marketify-hero.jpg',
        width: 1280,
        height: 720,
        alt: 'Portada de la tienda e-commerce Marketify',
        surface: 'light',
      },
      {
        label: 'Dashboard',
        webp: '/api/media/marketify-admin.webp',
        fallback: '/api/media/marketify-admin.jpg',
        width: 1280,
        height: 714,
        alt: 'Panel administrativo de analíticas en Marketify',
        surface: 'dark',
      },
    ],
    architecture_steps: [
      'React 19 + Vite',
      'Fastify 5 REST + Zod',
      'JWT + RBAC + Rate Limit',
      'Prisma ORM + SQLite',
      'Swagger UI / OpenAPI',
    ],
    learnings: [
      'Validación estricta de contratos entrada/salida con Zod y generación de documentación viva en Swagger UI.',
      'Desacoplamiento completo entre cliente SPA y capa REST para habilitar pruebas independientes y despliegue en contenedores.',
    ],
    technologies: ['TypeScript', 'React 19', 'Vite 8', 'Fastify 5', 'Prisma 6', 'SQLite', 'Zod', 'Swagger UI'],
    repos: [
      { label: 'Frontend', url: 'https://github.com/jeisonMolina21/Marketify' },
      { label: 'Backend', url: 'https://github.com/jeisonMolina21/Marketify-Back' },
    ],
    sort_order: 1,
  },
  {
    slug: 'corecredential',
    title: 'CoreCredential',
    category: 'fullstack',
    category_label: 'Fullstack',
    year: '2026',
    featured: false,
    span: 'wide',
    seo_title: 'CoreCredential: SaaS de carnets QR | Jeison Molina',
    seo_description:
      'Caso de estudio de CoreCredential: SaaS multi-tenant para diseñar, emitir y validar carnets digitales con QR, React 19, Express, MySQL y Mercado Pago.',
    tagline: 'SaaS multi-tenant para diseñar, emitir y validar carnets digitales con QR y suscripciones.',
    stack_line: 'React 19 · Express · Sequelize · MySQL · Mercado Pago · JWT',
    description: 'SaaS multi-tenant para diseñar, emitir y validar carnets digitales con QR y suscripciones.',
    challenge:
      'Reemplazar carnets físicos propensos a falsificación y centralizar sedes, áreas, cargos y cuotas por empresa.',
    action:
      'API Express con Sequelize, MySQL, Helmet y JWT junto a un portal React 19 con diseñador de plantillas y cobros vía Mercado Pago.',
    result:
      'Más de 5.000 credenciales gestionables con identidad visual personalizada y aislamiento lógico por organización.',
    image_url: '/api/media/corecredential-dark.jpg',
    github_url: 'https://github.com/jeisonMolina21/CoreCredencialFront',
    tech_stack: 'React 19, Vite, Express, Sequelize, MySQL, JWT, Mercado Pago, Joi',
    images: [
      {
        label: 'Plataforma',
        webp: '/api/media/corecredential-dark.webp',
        fallback: '/api/media/corecredential-dark.jpg',
        width: 1280,
        height: 720,
        alt: 'Portada SaaS de gestión inteligente de carnets digitales en CoreCredential',
        surface: 'light',
      },
      {
        label: 'Actividad',
        webp: '/api/media/corecredential-preview.webp',
        fallback: '/api/media/corecredential-preview.png',
        width: 1280,
        height: 720,
        alt: 'Panel administrativo y vista HTML de CoreCredential',
        surface: 'light',
      },
    ],
    architecture_steps: [
      'Diseñador React 19',
      'API Express + Joi',
      'Auth JWT Multi-tenant',
      'Sequelize + MySQL',
      'Webhooks Mercado Pago',
    ],
    learnings: [
      'Modelado multi-tenant seguro garantizando que cada sede y empresa consulte únicamente sus propias credenciales.',
      'Flujo idempotente de suscripciones y validación instantánea de QR en dispositivos móviles.',
    ],
    technologies: ['React 19', 'Vite', 'Express', 'Sequelize', 'MySQL', 'JWT', 'Mercado Pago', 'Joi'],
    repos: [
      { label: 'Frontend', url: 'https://github.com/jeisonMolina21/CoreCredencialFront' },
      { label: 'Backend', url: 'https://github.com/jeisonMolina21/CoreCredencialBack' },
      { label: 'HTML/CSS/JS', url: 'https://github.com/jeisonMolina21/CoreCredential-Front-HTML' },
    ],
    sort_order: 2,
  },
  {
    slug: 'guamal',
    title: 'Guamal (Villa MCJ)',
    category: 'fullstack',
    category_label: 'Fullstack',
    year: '2026',
    featured: false,
    span: 'narrow',
    seo_title: 'Guamal Villa MCJ: Reservas y cabañas | Jeison Molina',
    seo_description:
      'Caso de estudio de Guamal (Villa MCJ): plataforma de reservas para cabañas bioclimáticas con Astro 7, React 19, Fastify 5, Zod y concierge IA en n8n.',
    tagline:
      'Plataforma de reservas y turismo campestre para cabañas bioclimáticas en Guamal, Meta, con concierge IA en n8n.',
    stack_line: 'Astro 7 · React 19 · Fastify 5 · TypeScript · Tailwind 4 · n8n',
    description:
      'Plataforma de reservas y turismo campestre para cabañas bioclimáticas en Guamal, Meta, con concierge IA en n8n.',
    challenge:
      'Unificar el catálogo del refugio, la consulta de disponibilidad check-in/check-out y la atención automática de huéspedes desde web y móvil.',
    action:
      'Arquitectura de islas en Astro 7 + React 19 con Nanostores, API Fastify 5 + Zod + Sequelize, cliente móvil web y concierge IA en Typebot + n8n + Gemini.',
    result:
      'Tres clientes web/móvil compartiendo el mismo backend tipado en Docker + Nginx y atención 24/7 respaldada por PostgreSQL.',
    image_url: '/api/media/urbanos-preview.jpg',
    github_url: 'https://github.com/jeisonMolina21/Guamal-Front',
    tech_stack: 'Astro 7, React 19, Tailwind 4, Fastify 5, TypeScript, Zod, Sequelize, Nanostores, n8n',
    images: [
      {
        label: 'Villa MCJ',
        webp: '/api/media/urbanos-preview.webp',
        fallback: '/api/media/urbanos-preview.jpg',
        width: 1280,
        height: 720,
        alt: 'Portada real de Villa MCJ en Vereda Las Violetas, Guamal, Meta',
        surface: 'photo',
      },
      {
        label: 'Reservas',
        webp: '/api/media/guamal-reservas.webp',
        fallback: '/api/media/guamal-reservas.jpg',
        width: 1280,
        height: 720,
        alt: 'Buscador real de disponibilidad check-in y check-out en Guamal Mini Barrio',
        surface: 'photo',
      },
    ],
    architecture_steps: [
      'Astro 7 + Islas React 19',
      'Buscador Check-in / Check-out',
      'API Fastify 5 + Zod',
      'Typebot + n8n + Gemini',
      'Nginx + Docker',
    ],
    learnings: [
      'Reutilización de esquemas y reglas de disponibilidad entre la landing principal, el portal HTML de reservas y el cliente móvil.',
      'Integración de un concierge IA en n8n con memoria en PostgreSQL sin acoplar la lógica conversacional al frontend.',
    ],
    technologies: ['Astro 7', 'React 19', 'Tailwind 4', 'Fastify 5', 'TypeScript', 'Zod', 'Sequelize', 'Nanostores', 'n8n'],
    repos: [
      { label: 'Frontend', url: 'https://github.com/jeisonMolina21/Guamal-Front' },
      { label: 'Backend', url: 'https://github.com/jeisonMolina21/Guamal-Back' },
      { label: 'Móvil', url: 'https://github.com/jeisonMolina21/Guamal-Mobile' },
      { label: 'HTML', url: 'https://github.com/jeisonMolina21/Guamal-Front-HTML' },
    ],
    sort_order: 3,
  },
  {
    slug: 'kairos',
    title: 'Kairós',
    category: 'automation',
    category_label: 'Automatización',
    year: '2026',
    featured: false,
    span: 'narrow',
    seo_title: 'Kairós: ETL biométrico en Python | Jeison Molina',
    seo_description:
      'Caso de estudio de Kairós: motor ETL en Python y Pandas empaquetado como ejecutable Windows que concilia más de 50.000 marcas biométricas para nómina.',
    tagline: 'Motor Python y ejecutable de escritorio que transforma reportes biométricos en Excel listo para nómina.',
    stack_line: 'Python · Pandas · Automatización Excel · PyInstaller',
    description:
      'Motor Python y ejecutable de escritorio que transforma reportes biométricos en Excel listo para nómina.',
    challenge:
      'Conciliar manualmente miles de registros de asistencia en Excel tomaba días cada mes y abría espacio a errores.',
    action:
      'Scripts ETL en Python que limpian, agrupan por departamento y reordenan hojas de asistencia, empaquetados con instalador automático .exe.',
    result: 'Procesa más de 50.000 marcas diarias y elimina hasta 12 días de trabajo manual al mes.',
    image_url: '/api/media/kairos-dashboard.jpg',
    github_url: 'https://github.com/jeisonMolina21/kairos-1.1',
    tech_stack: 'Python, Pandas, PyInstaller, Excel ETL, Batch',
    images: [
      {
        label: 'Pipeline',
        webp: '/api/media/kairos-dashboard.webp',
        fallback: '/api/media/kairos-dashboard.jpg',
        width: 1200,
        height: 670,
        alt: 'Vista del pipeline de conciliación biométrica Kairós',
        surface: 'dark',
      },
    ],
    architecture_steps: [
      'Export Biométrico Raw',
      'Limpieza con Pandas',
      'Agrupación por Área',
      'Excel Validado Nómina',
      'Empaquetado PyInstaller',
    ],
    learnings: [
      'Detección determinista de anomalías en marcaciones duplicadas, turnos nocturnos y campos vacíos.',
      'Empaquetado autónomo con PyInstaller para usuarios finales sin instalar Python.',
    ],
    technologies: ['Python', 'Pandas', 'PyInstaller', 'Excel ETL', 'Batch'],
    repos: [
      { label: 'kairos-1.1', url: 'https://github.com/jeisonMolina21/kairos-1.1' },
      { label: 'kairos v1', url: 'https://github.com/jeisonMolina21/kairos' },
    ],
    sort_order: 4,
  },
  {
    slug: 'homeserver-ia',
    title: 'Portafolio y Homeserver IA',
    category: 'automation',
    category_label: 'Automatización',
    year: '2026',
    featured: false,
    span: 'wide',
    seo_title: 'Homeserver IA: n8n, Ollama y Docker | Jeison Molina',
    seo_description:
      'Caso de estudio del homeserver IA en Ubuntu Server (8 vCPU, 14 GiB RAM): 19 contenedores Docker, n8n, Ollama CPU, PostgreSQL y Cloudflare Zero Trust.',
    tagline:
      'Ubuntu Server (8 vCPU / 14 GiB RAM) con 19 contenedores Docker, 6 workflows activos en n8n (129 nodos) y Ollama CPU local.',
    stack_line: 'Ubuntu · Docker Compose · n8n · Ollama · PostgreSQL · Cloudflare',
    description:
      'Ubuntu Server (8 vCPU / 14 GiB RAM) con 19 contenedores Docker, 6 workflows activos en n8n (129 nodos) y Ollama CPU local.',
    challenge:
      'Ejecutar este portafolio, aplicaciones web, utilidades ofimáticas, bases de datos y 12 workflows documentados en n8n sin abrir puertos del router ni pagar APIs de inferencia.',
    action:
      'Stack Ubuntu en Docker Compose (19 contenedores) con Nginx Alpine, PostgreSQL 16, MariaDB, Redis, Typebot, Nextcloud, BentoPDF, Cloudflare Tunnel y 4 modelos Ollama CPU.',
    result:
      'Despliegue continuo en portafolio.markivo.site con 6 workflows activos (129 nodos), 158 vacantes deduplicadas y cero costos recurrentes de inferencia.',
    image_url: '/api/media/hermes-dashboard.jpg',
    github_url: 'https://github.com/jeisonMolina21/Portafolio-Front',
    tech_stack: 'Astro 6, React 19, Next.js, Docker Compose, Nginx, n8n, Ollama, PostgreSQL, Cloudflare Tunnel',
    images: [
      {
        label: 'Orquestación',
        webp: '/api/media/hermes-dashboard.webp',
        fallback: '/api/media/hermes-dashboard.jpg',
        width: 1200,
        height: 670,
        alt: 'Orquestación de flujos e identidades en el homeserver privado',
        surface: 'dark',
      },
      {
        label: 'BentoPDF',
        webp: '/api/media/homeserver-bentopdf.webp',
        fallback: '/api/media/homeserver-bentopdf.jpg',
        width: 1280,
        height: 720,
        alt: 'Herramienta BentoPDF autohospedada en el homeserver sobre Docker',
        surface: 'dark',
      },
    ],
    architecture_steps: [
      'Cloudflare Zero Trust',
      'Nginx Alpine Static',
      'Docker Compose Stack',
      'n8n + PostgreSQL + Redis',
      'Ollama CPU Local',
    ],
    learnings: [
      'Control estricto de memoria RAM en inferencia CPU usando keep-alive y un solo modelo cargado a la vez.',
      'Publicación segura de múltiples servicios internos sin apertura de puertos ni IP pública fija.',
    ],
    technologies: ['Astro 6', 'React 19', 'Next.js', 'Docker Compose', 'Nginx', 'n8n', 'Ollama', 'Cloudflare Tunnel'],
    repos: [
      { label: 'Portafolio Front', url: 'https://github.com/jeisonMolina21/Portafolio-Front' },
      { label: 'Portafolio Back', url: 'https://github.com/jeisonMolina21/Portafolio-Back' },
    ],
    sort_order: 5,
  },
];

const AGENTS_SEED = [
  {
    workflow_key: 'career-agent',
    tab_label: 'Carrera IA',
    title: 'Agente Integral de Carrera y Empleo (All-in-One)',
    summary:
      'Flujo principal de 67 nodos que orquesta búsqueda laboral, deduplicación en sent_jobs y asistencia vía Telegram con PostgreSQL y Ollama CPU.',
    category: 'Agente IA',
    status: 'activo',
    filename: 'n8n_db/x7gfYXUwoxk9aCu8.json',
    latency: '67 nodos · CPU local',
    nodes: [
      { stage: 'Trigger', title: 'Cron / Telegram', sub: 'Evento cifrado' },
      { stage: 'LLM local', title: 'Qwen 2.5 3B', sub: 'Ollama CPU (4 modelos)' },
      { stage: 'Memoria', title: 'PostgreSQL 16', sub: 'sent_jobs + chat' },
      { stage: 'Acción', title: 'Telegram Bot', sub: 'Resumen accionable' },
    ],
    stats: [
      { label: 'Nodos', value: '67 nodos' },
      { label: 'Vacantes DB', value: '158 sent_jobs' },
      { label: 'Errores DLQ', value: '0' },
    ],
    payload: `{
  "workflow_id": "x7gfYXUwoxk9aCu8",
  "active": true,
  "nodes": 67,
  "llm_provider": "n8n-ollama",
  "models": ["qwen2.5:3b", "qwen2.5-coder:3b", "qwen2.5-coder:1.5b", "deepseek-r1:1.5b"],
  "database": "job_agent",
  "sent_jobs_count": 158,
  "bot_chat_memory": 10,
  "workflow_error_dlq": 0
}`,
    sort_order: 1,
  },
  {
    workflow_key: 'academic-v6',
    tab_label: 'Académica V6',
    title: 'Agente de Verificación Académica V6 (Trigger Correo - Definitivo)',
    summary:
      'Workflow de 22 nodos activado por correo mediante Microsoft Graph API y PostgreSQL para validar solicitudes y preparar respuestas trazables.',
    category: 'M365 / Graph',
    status: 'activo',
    filename: 'n8n_db/TjnIhFPYavLkUopU.json',
    latency: '22 nodos · OAuth 2.0',
    nodes: [
      { stage: 'Trigger', title: 'MS Graph API', sub: 'Shared Mailbox' },
      { stage: 'Parser', title: 'Extracción ID', sub: 'Validación datos' },
      { stage: 'Datos', title: 'PostgreSQL 16', sub: 'Consulta estado' },
      { stage: 'Salida', title: 'Borrador Outlook', sub: 'Revisión humana' },
    ],
    stats: [
      { label: 'Nodos', value: '22 nodos' },
      { label: 'Auth', value: 'OAuth 2.0' },
      { label: 'Estado', value: 'Activo' },
    ],
    payload: `{
  "workflow_id": "TjnIhFPYavLkUopU",
  "active": true,
  "nodes": 22,
  "trigger": "microsoft_graph_email",
  "auth": "oauth2_credentials",
  "output": "outlook_draft_created"
}`,
    sort_order: 2,
  },
  {
    workflow_key: 'villamcj-concierge',
    tab_label: 'Villa MCJ IA',
    title: 'Villa MCJ - Concierge IA Web (Gemini + Postgres)',
    summary:
      'Asistente web de 9 nodos conectado a Gemini y PostgreSQL para resolver dudas sobre cabañas bioclimáticas, tarifas y disponibilidad en Guamal.',
    category: 'Agente IA',
    status: 'activo',
    filename: 'n8n_db/nIT3FPYgl4YgAXXK.json',
    latency: '9 nodos · Gemini',
    nodes: [
      { stage: 'Canal', title: 'Chat Web Villa MCJ', sub: 'Webhook HTTPS' },
      { stage: 'IA', title: 'Gemini', sub: 'Contexto turismo' },
      { stage: 'Memoria', title: 'PostgreSQL 16', sub: 'Historial sesión' },
      { stage: 'Salida', title: 'Respuesta JSON', sub: 'Disponibilidad' },
    ],
    stats: [
      { label: 'Nodos', value: '9 nodos' },
      { label: 'Backend', value: 'hs_villamcj_back' },
      { label: 'Estado', value: 'Activo' },
    ],
    payload: `{
  "workflow_id": "nIT3FPYgl4YgAXXK",
  "active": true,
  "nodes": 9,
  "paired_flows": ["wfTypebotVilla1", "wfMediaProxy001"],
  "backend_service": "hs_villamcj_back:3002"
}`,
    sort_order: 3,
  },
  {
    workflow_key: 'typebot-portafolio',
    tab_label: 'Typebot Portafolio',
    title: 'WF_Typebot_Portafolio',
    summary:
      'Webhook de 11 nodos que conecta el asistente conversacional Typebot del portafolio con contexto actualizado desde PostgreSQL y Redis.',
    category: 'Automatización',
    status: 'activo',
    filename: 'n8n_db/wfTypebotPorta1.json',
    latency: '11 nodos · Redis',
    nodes: [
      { stage: 'Entrada', title: 'Typebot Viewer', sub: 'typebot_viewer:8092' },
      { stage: 'Sesión', title: 'Redis 7', sub: 'Estado conversacional' },
      { stage: 'Contexto', title: 'API Portafolio', sub: 'hs_portafolio_back' },
      { stage: 'Salida', title: 'Respuesta guiada', sub: 'Proyectos y CVs' },
    ],
    stats: [
      { label: 'Nodos', value: '11 nodos' },
      { label: 'Cache', value: 'typebot_redis' },
      { label: 'Estado', value: 'Activo' },
    ],
    payload: `{
  "workflow_id": "wfTypebotPorta1",
  "active": true,
  "nodes": 11,
  "cache": "typebot_redis",
  "target_api": "hs_portafolio_back:3001"
}`,
    sort_order: 4,
  },
  {
    workflow_key: 'typebot-villamcj',
    tab_label: 'Typebot Villa',
    title: 'WF_Typebot_VillaMCJ',
    summary:
      'Flujo activo de 11 nodos que enruta consultas de huéspedes desde Typebot hacia el backend de reservas de cabañas en Guamal.',
    category: 'Automatización',
    status: 'activo',
    filename: 'n8n_db/wfTypebotVilla1.json',
    latency: '11 nodos · Webhook',
    nodes: [
      { stage: 'Canal', title: 'Typebot Builder', sub: 'typebot_builder:8091' },
      { stage: 'Validación', title: 'Check-in / Out', sub: 'Fechas y huéspedes' },
      { stage: 'API', title: 'hs_villamcj_back', sub: 'Puerto 3002' },
      { stage: 'Salida', title: 'Pre-reserva', sub: 'Resumen huésped' },
    ],
    stats: [
      { label: 'Nodos', value: '11 nodos' },
      { label: 'Servicio', value: 'Villa MCJ' },
      { label: 'Estado', value: 'Activo' },
    ],
    payload: `{
  "workflow_id": "wfTypebotVilla1",
  "active": true,
  "nodes": 11,
  "target_api": "hs_villamcj_back:3002"
}`,
    sort_order: 5,
  },
  {
    workflow_key: 'media-drive-proxy',
    tab_label: 'Drive Proxy',
    title: 'WF_Media_Drive_Proxy',
    summary:
      'Proxy activo de 9 nodos que entrega recursos multimedia alojados en Google Drive sin exponer credenciales ni enlaces directos.',
    category: 'Integración',
    status: 'activo',
    filename: 'n8n_db/wfMediaProxy001.json',
    latency: '9 nodos · Streaming',
    nodes: [
      { stage: 'Petición', title: 'Webhook HTTP', sub: 'ID de recurso' },
      { stage: 'Validación', title: 'Whitelist / MIME', sub: 'Control acceso' },
      { stage: 'Origen', title: 'Google Drive API', sub: 'OAuth 2.0' },
      { stage: 'Entrega', title: 'Binario cacheado', sub: 'Cabeceras HTTP' },
    ],
    stats: [
      { label: 'Nodos', value: '9 nodos' },
      { label: 'Origen', value: 'Google Drive' },
      { label: 'Estado', value: 'Activo' },
    ],
    payload: `{
  "workflow_id": "wfMediaProxy001",
  "active": true,
  "nodes": 9,
  "source": "google_drive_api"
}`,
    sort_order: 6,
  },
  {
    workflow_key: 'sena-evaluator',
    tab_label: 'Evaluador SENA',
    title: 'Evaluador Automático de Evidencias SENA V6.1',
    summary:
      'Workflow de 19 nodos en laboratorio para revisar evidencias académicas con rúbricas estructuradas y plantillas sincronizadas en Drive.',
    category: 'Laboratorio',
    status: 'borrador',
    filename: 'n8n_db/sqSyGLeqfGCidMnR.json',
    latency: '19 nodos · Lab',
    nodes: [
      { stage: 'Entrada', title: 'Evidencia PDF/DOC', sub: 'Google Drive' },
      { stage: 'Rúbrica', title: 'Análisis IA', sub: 'Criterios SENA' },
      { stage: 'Validación', title: 'Reglas V6.1', sub: 'Puntaje y hallazgos' },
      { stage: 'Salida', title: 'Informe', sub: 'Retroalimentación' },
    ],
    stats: [
      { label: 'Nodos', value: '19 nodos' },
      { label: 'Versión', value: 'V6.1' },
      { label: 'Estado', value: 'Borrador' },
    ],
    payload: `{
  "workflow_id": "sqSyGLeqfGCidMnR",
  "active": false,
  "nodes": 19,
  "stage": "lab_testing"
}`,
    sort_order: 7,
  },
  {
    workflow_key: 'redactor-pruebas',
    tab_label: 'Redactor QA',
    title: 'Agente Redactor de Pruebas - 5 Casos Reales',
    summary:
      'Flujo compacto de 4 nodos en laboratorio orientado a redactar casos de prueba reales y criterios de aceptación estructurados.',
    category: 'Laboratorio',
    status: 'borrador',
    filename: 'n8n_db/3kmd7VQxcIjFmrWf.json',
    latency: '4 nodos · Lab',
    nodes: [
      { stage: 'Entrada', title: 'Spec de flujo', sub: '5 casos base' },
      { stage: 'Redacción', title: 'Prompt QA', sub: 'Formato uniforme' },
      { stage: 'Validación', title: 'Checklist', sub: 'Precondiciones' },
      { stage: 'Salida', title: 'Payload pruebas', sub: 'Revisión manual' },
    ],
    stats: [
      { label: 'Nodos', value: '4 nodos' },
      { label: 'Cobertura', value: '5 casos' },
      { label: 'Estado', value: 'Borrador' },
    ],
    payload: `{
  "workflow_id": "3kmd7VQxcIjFmrWf",
  "active": false,
  "nodes": 4,
  "stage": "lab_testing"
}`,
    sort_order: 8,
  },
  {
    workflow_key: 'graduados-pruebas',
    tab_label: 'Graduados QA',
    title: 'Verificación de Graduados PruebasMari',
    summary:
      'Banco de pruebas de 22 nodos que replica la verificación documental de graduados antes de promover cambios al flujo académico productivo.',
    category: 'Laboratorio',
    status: 'borrador',
    filename: 'n8n_db/tCyLxfYR6IJP6qje.json',
    latency: '22 nodos · Lab',
    nodes: [
      { stage: 'Trigger', title: 'Caso simulado', sub: 'Staging QA' },
      { stage: 'Cruce', title: 'Base histórica', sub: 'Graduados' },
      { stage: 'Reglas', title: 'Validación estado', sub: 'Sin side-effects' },
      { stage: 'Salida', title: 'Dictamen prueba', sub: 'Trazabilidad' },
    ],
    stats: [
      { label: 'Nodos', value: '22 nodos' },
      { label: 'Entorno', value: 'Pruebas' },
      { label: 'Estado', value: 'Borrador' },
    ],
    payload: `{
  "workflow_id": "tCyLxfYR6IJP6qje",
  "active": false,
  "nodes": 22,
  "stage": "staging_qa"
}`,
    sort_order: 9,
  },
  {
    workflow_key: 'upload-sena-templates',
    tab_label: 'Plantillas SENA',
    title: 'Subir Plantillas SENA a Google Drive',
    summary:
      'Utilidad de 3 nodos para cargar y versionar plantillas base empleadas por el evaluador automático de evidencias SENA.',
    category: 'Utilidad',
    status: 'borrador',
    filename: 'n8n_db/uploadSenaTemplates01.json',
    latency: '3 nodos · Drive',
    nodes: [
      { stage: 'Trigger', title: 'Manual / Webhook', sub: 'Carga controlada' },
      { stage: 'Mapeo', title: 'Metadatos', sub: 'Carpeta destino' },
      { stage: 'Storage', title: 'Google Drive', sub: 'Plantillas base' },
      { stage: 'Estado', title: 'ID registrado', sub: 'Listo para V6.1' },
    ],
    stats: [
      { label: 'Nodos', value: '3 nodos' },
      { label: 'Destino', value: 'Google Drive' },
      { label: 'Estado', value: 'Borrador' },
    ],
    payload: `{
  "workflow_id": "uploadSenaTemplates01",
  "active": false,
  "nodes": 3,
  "destination": "google_drive"
}`,
    sort_order: 10,
  },
  {
    workflow_key: 'sub-academic',
    tab_label: 'Sub Agenda',
    title: '[Subflujo] Agenda Académica',
    summary:
      'Subflujo modular de 4 nodos diseñado para consultar y consolidar entregas y fechas clave de la agenda académica.',
    category: 'Subflujo',
    status: 'borrador',
    filename: 'n8n_db/subAcademic00001.json',
    latency: '4 nodos · Subflujo',
    nodes: [
      { stage: 'Entrada', title: 'Execute Workflow', sub: 'Parámetros fecha' },
      { stage: 'Consulta', title: 'Eventos', sub: 'Calendario / DB' },
      { stage: 'Filtro', title: 'Prioridad', sub: 'Pendientes' },
      { stage: 'Retorno', title: 'Resumen JSON', sub: 'Al flujo padre' },
    ],
    stats: [
      { label: 'Nodos', value: '4 nodos' },
      { label: 'Tipo', value: 'Subflujo' },
      { label: 'Estado', value: 'Borrador' },
    ],
    payload: `{
  "workflow_id": "subAcademic00001",
  "active": false,
  "nodes": 4,
  "type": "subworkflow"
}`,
    sort_order: 11,
  },
  {
    workflow_key: 'sub-finances',
    tab_label: 'Sub Finanzas',
    title: '[Subflujo] Finanzas Personales',
    summary:
      'Subflujo reutilizable de 9 nodos para registrar movimientos, categorizar gastos y devolver balances consolidados al asistente principal.',
    category: 'Subflujo',
    status: 'borrador',
    filename: 'n8n_db/subFinances00001.json',
    latency: '9 nodos · Subflujo',
    nodes: [
      { stage: 'Entrada', title: 'Execute Workflow', sub: 'Registro gasto/ingreso' },
      { stage: 'Normaliza', title: 'Categoría y monto', sub: 'Validación numérica' },
      { stage: 'Persistencia', title: 'PostgreSQL 16', sub: 'Libro personal' },
      { stage: 'Retorno', title: 'Balance periodo', sub: 'Resumen JSON' },
    ],
    stats: [
      { label: 'Nodos', value: '9 nodos' },
      { label: 'Tipo', value: 'Subflujo' },
      { label: 'Estado', value: 'Borrador' },
    ],
    payload: `{
  "workflow_id": "subFinances00001",
  "active": false,
  "nodes": 9,
  "type": "subworkflow"
}`,
    sort_order: 12,
  },
  {
    workflow_key: 'homeserver',
    tab_label: 'Homeserver',
    title: 'Ubuntu Server · 8 vCPU / 14 GiB RAM y 19 contenedores',
    summary:
      'Ecosistema autohospedado (3.2 GiB usados / 11 GiB libres) con n8n, Ollama CPU, PostgreSQL 16, MariaDB, Typebot, Nextcloud, Collabora, BentoPDF y 4 backends.',
    category: 'Infraestructura',
    status: 'activo',
    filename: 'homeserver/docker-stacks.yml',
    latency: '0 puertos WAN',
    nodes: [
      { stage: 'Edge', title: 'Cloudflare Tunnel', sub: '*.markivo.site' },
      { stage: 'Proxy', title: 'hs_web_proxy', sub: 'Nginx ports 8081-8087' },
      { stage: 'Apps', title: '4 Backends + Typebot', sub: 'Ports 3001-3004 / 8091+' },
      { stage: 'Datos e IA', title: 'PG16 + Ollama CPU', sub: '8 vCPU · 14 GiB RAM' },
    ],
    stats: [
      { label: 'Hardware', value: '8 vCPU / 14 GiB' },
      { label: 'Contenedores', value: '19 activos' },
      { label: 'Workflows', value: '6 activos (129 nodos)' },
    ],
    payload: `hardware: { vcpu: 8, ram_gib: 14, ram_used_gib: 3.2, ram_available_gib: 11 }
workflows_n8n: { named_total: 12, active: 6, active_nodes: 129, lab: 6, lab_nodes: 61 }
stacks:
  ai_stack: [n8n-engine, n8n-ollama, n8n-postgres, job-connector, dsh-server]
  apps_stack: [hs_portafolio_back, hs_villamcj_back, hs_ecommerce_back, hs_corecredential_back, hs_web_proxy]
  chatbot_stack: [typebot_builder, typebot_viewer, typebot_redis, typebot_mailpit]
  office_stack: [hs_nextcloud, hs_collabora, hs_bentopdf]
  infra: [hs_mariadb, hs_portainer]`,
    sort_order: 13,
  },
];

const ARCHIVE_REPOS_SEED = [
  {
    name: 'Marketify',
    summary: 'E-commerce React 19 + Fastify 5 + Prisma con Swagger y Zod.',
    language: 'TypeScript',
    links: [
      { label: 'Front', url: 'https://github.com/jeisonMolina21/Marketify' },
      { label: 'Back', url: 'https://github.com/jeisonMolina21/Marketify-Back' },
    ],
    sort_order: 1,
  },
  {
    name: 'CoreCredential',
    summary: 'Carnets digitales multi-tenant con QR y Mercado Pago.',
    language: 'JavaScript',
    links: [
      { label: 'Front', url: 'https://github.com/jeisonMolina21/CoreCredencialFront' },
      { label: 'Back', url: 'https://github.com/jeisonMolina21/CoreCredencialBack' },
      { label: 'HTML', url: 'https://github.com/jeisonMolina21/CoreCredential-Front-HTML' },
    ],
    sort_order: 2,
  },
  {
    name: 'Guamal (Villa MCJ)',
    summary: 'Plataforma de reservas y cabañas bioclimáticas en Guamal, Meta (web, HTML y móvil).',
    language: 'TypeScript',
    links: [
      { label: 'Front', url: 'https://github.com/jeisonMolina21/Guamal-Front' },
      { label: 'Back', url: 'https://github.com/jeisonMolina21/Guamal-Back' },
      { label: 'Móvil', url: 'https://github.com/jeisonMolina21/Guamal-Mobile' },
      { label: 'HTML', url: 'https://github.com/jeisonMolina21/Guamal-Front-HTML' },
    ],
    sort_order: 3,
  },
  {
    name: 'Kairós',
    summary: 'Automatización Python de asistencia biométrica e instalador .exe.',
    language: 'Python',
    links: [
      { label: 'v1.1', url: 'https://github.com/jeisonMolina21/kairos-1.1' },
      { label: 'v1.0', url: 'https://github.com/jeisonMolina21/kairos' },
    ],
    sort_order: 4,
  },
  {
    name: 'Portafolio',
    summary: 'Este sitio en Astro 6 + API Next.js servidos con Docker y Nginx.',
    language: 'TypeScript',
    links: [
      { label: 'Front', url: 'https://github.com/jeisonMolina21/Portafolio-Front' },
      { label: 'Back', url: 'https://github.com/jeisonMolina21/Portafolio-Back' },
    ],
    sort_order: 5,
  },
  {
    name: 'pizza-planeta',
    summary: 'Landing responsive para restaurante creada con HTML, CSS y JS.',
    language: 'CSS / JS',
    links: [{ label: 'Repo', url: 'https://github.com/jeisonMolina21/pizza-planeta' }],
    sort_order: 6,
  },
  {
    name: 'PRODUCT-CARD',
    summary: 'Tarjeta de producto interactiva con variantes y control de stock.',
    language: 'HTML / JS',
    links: [{ label: 'Repo', url: 'https://github.com/jeisonMolina21/PRODUCT-CARD' }],
    sort_order: 7,
  },
];

const CV_DOCUMENTS_SEED = [
  {
    role_key: 'fullstack',
    label: 'Fullstack',
    headline: 'Desarrollador Full Stack | React 19, Astro, Fastify 5 y SQL',
    location_line: 'Bogotá, Colombia · Remoto LATAM/US · andreyyeisonmg@gmail.com · +57 350 549 8014',
    summary:
      'Desarrollador Full Stack especializado en aplicaciones web, APIs REST tipadas y bases de datos con React 19, Astro, Node.js (Fastify 5 y Express), TypeScript, PostgreSQL, MySQL y SQLite. Enfocado en validación con Zod, seguridad JWT/OAuth2, rendimiento y despliegues en Docker.',
    file_url: '/cv-fullstack.pdf',
    download_name: 'CV_Jeison_Molina_Fullstack.pdf',
    experience: [
      {
        role: 'Auxiliar de Tecnología',
        company: 'Fundación Universitaria Horizonte · Bogotá',
        period: 'Jul 2025 – Dic 2026',
        highlights: [
          'Arquitecté la plataforma de carnetización digital (React, Node.js/Express, PostgreSQL/MySQL) con JWT y RBAC para más de 5.000 usuarios.',
          'Integré Microsoft Graph API y Azure AD para sincronizar y aprovisionar más de 500 cuentas institucionales.',
          'Optimicé vistas y consultas críticas de base de datos reduciendo tiempos de respuesta en un 40%.',
        ],
      },
      {
        role: 'Desarrollador Fullstack y Backend',
        company: 'Freelance · Remoto',
        period: 'Abr 2024 – Actualidad',
        highlights: [
          'Construí Marketify con React 19, TypeScript, Fastify 5, Prisma, SQLite, Zod y 10 rutas REST documentadas en OpenAPI/Swagger.',
          'Desarrollé CoreCredential (SaaS multi-tenant de carnets QR con Express, Sequelize, MySQL y Mercado Pago) y Guamal (Astro 7 + Fastify 5).',
          'Creé índices y procedimientos almacenados acelerando reportes SQL en un 60%.',
        ],
      },
      {
        role: 'Técnico de Soporte',
        company: 'Gi Group · Bogotá',
        period: 'Oct 2023 – Mar 2024',
        highlights: [
          'Desarrollé scripts de integración en Python y SQL para sincronización empresarial con logs estructurados (+30% estabilidad).',
        ],
      },
    ],
    skills: [
      { group: 'Lenguajes', items: 'TypeScript, JavaScript (ES6+), Python, SQL' },
      { group: 'Frontend', items: 'React 19, Astro 6/7, Next.js, Tailwind CSS 4, HTML5, CSS3' },
      { group: 'Backend', items: 'Node.js, Fastify 5, Express, REST APIs, Zod, Prisma, Sequelize, JWT, OAuth 2.0' },
      { group: 'Datos y DevOps', items: 'PostgreSQL, MySQL/MariaDB, SQLite, SQL Server, Docker, Nginx, Git, Linux' },
    ],
    education: [
      'Ingeniería de Sistemas (7mo semestre) · CUN (2023 – 2027)',
      'Tecnólogo en Análisis y Desarrollo de Software · SENA (2025 – 2027)',
    ],
    projects: [
      {
        name: 'Marketify',
        stack: 'React 19, TypeScript, Fastify 5, Prisma, SQLite, Zod, Swagger UI',
        desc: 'E-commerce tipado con catálogo, carrito, RBAC, cotizaciones y webhooks documentados en OpenAPI.',
      },
      {
        name: 'CoreCredential',
        stack: 'React 19, Express, Sequelize, MySQL, JWT, Mercado Pago',
        desc: 'SaaS multi-tenant para diseñar, emitir y validar carnets digitales con códigos QR únicos.',
      },
    ],
    sort_order: 1,
  },
  {
    role_key: 'automation',
    label: 'IA y n8n',
    headline: 'Desarrollador Python y Automatización | ETL, RPA, n8n e IA local',
    location_line: 'Bogotá, Colombia · Remoto LATAM/US · andreyyeisonmg@gmail.com · +57 350 549 8014',
    summary:
      'Desarrollador Python y Automatización enfocado en pipelines ETL, RPA, integración de APIs y agentes IA con Pandas, Excel, SQL, Power BI, n8n, Microsoft Graph API, Gemini y Ollama. Orquestación de flujos asíncronos, webhooks y bases de datos PostgreSQL y MySQL.',
    file_url: '/cv-automation.pdf',
    download_name: 'CV_Jeison_Molina_Automation.pdf',
    experience: [
      {
        role: 'Auxiliar de Tecnología',
        company: 'Fundación Universitaria Horizonte · Bogotá',
        period: 'Jul 2025 – Dic 2026',
        highlights: [
          'Construí pipelines ETL en Python y Pandas (Proyecto Kairós) para procesar 50.000+ marcas biométricas diarias con 99.8% de integridad.',
          'Automaticé aprovisionamiento de identidades M365/Azure AD con n8n, Python y Graph API (-70% validaciones manuales).',
          'Orquesté sub-workflows asíncronos en n8n para generación y envío de reportes académicos.',
        ],
      },
      {
        role: 'Desarrollador Python y Automatización IA',
        company: 'Freelance · Remoto',
        period: 'Abr 2024 – Actualidad',
        highlights: [
          'Desplegué homeserver IA con Ubuntu, Docker Compose, n8n, PostgreSQL y Ollama CPU (Qwen 2.5, DeepSeek R1) con $0/mes en tokens.',
          'Desarrollé scripts en Python para migrar Excel a MySQL y automatizar carga de datos (-60% tiempo manual).',
        ],
      },
      {
        role: 'Técnico de Soporte',
        company: 'Gi Group · Bogotá',
        period: 'Oct 2023 – Mar 2024',
        highlights: [
          'Implementé ETL en Python y MySQL alimentando Power BI, reduciendo a la mitad el tiempo de reportes ejecutivos.',
        ],
      },
    ],
    skills: [
      { group: 'Lenguajes', items: 'Python, SQL, TypeScript, JavaScript, PowerShell, Bash' },
      { group: 'Datos y ETL', items: 'Pandas, NumPy, Pipelines ETL, Excel Automation, PyInstaller, Power BI' },
      { group: 'Automatización e IA', items: 'n8n, Ollama (Qwen 2.5, DeepSeek R1), Microsoft Graph API, OAuth 2.0, RPA' },
      { group: 'Datos y DevOps', items: 'PostgreSQL, MySQL/MariaDB, Redis, Docker Compose, Linux, Cloudflare Tunnel' },
    ],
    education: [
      'Ingeniería de Sistemas (7mo semestre) · CUN (2023 – 2027)',
      'Tecnólogo en Análisis y Desarrollo de Software · SENA (2025 – 2027)',
    ],
    projects: [
      {
        name: 'Kairós',
        stack: 'Python, Pandas, Excel ETL, PyInstaller',
        desc: 'Motor de escritorio .exe que procesa más de 50.000 marcas biométricas diarias y ahorra hasta 12 días manuales al mes.',
      },
      {
        name: 'Homeserver IA y Orquestador n8n',
        stack: 'n8n, Ollama CPU, PostgreSQL, Docker Compose, Cloudflare Tunnel',
        desc: '6 workflows activos (129 nodos, 12 documentados) operando 24/7 con PostgreSQL y 4 modelos locales Ollama CPU sin APIs de pago.',
      },
    ],
    sort_order: 2,
  },
  {
    role_key: 'cloud',
    label: 'CloudOps',
    headline: 'Soporte TI, Microsoft 365 y CloudOps | Linux, Docker y Redes',
    location_line: 'Bogotá, Colombia · Remoto LATAM/US · andreyyeisonmg@gmail.com · +57 350 549 8014',
    summary:
      'Especialista en Soporte TI (N1/N2), Microsoft 365 y CloudOps con ServiceNow, Jira, Microsoft Entra ID (Azure AD), Ubuntu Server, Docker Compose, Nginx y Cloudflare Zero Trust. Enfocado en gestión de identidades, resolución de incidentes bajo SLA y operación segura de servicios.',
    file_url: '/cv-helpdesk.pdf',
    download_name: 'CV_Jeison_Molina_Soporte_CloudOps.pdf',
    experience: [
      {
        role: 'Auxiliar de Tecnología',
        company: 'Fundación Universitaria Horizonte · Bogotá',
        period: 'Jul 2025 – Dic 2026',
        highlights: [
          'Resolví 100+ incidentes mensuales N1/N2 en ServiceNow y Jira Service Desk con cumplimiento SLA superior al 95%.',
          'Administré el ciclo de vida, licencias y accesos de 500+ usuarios en Microsoft 365 y Microsoft Entra ID (Azure AD).',
          'Diagnostiqué redes cableadas, Wi-Fi, VPN, DNS y DHCP en laboratorios y dependencias académicas.',
        ],
      },
      {
        role: 'Consultor TI y CloudOps',
        company: 'Freelance · Remoto',
        period: 'Abr 2024 – Actualidad',
        highlights: [
          'Operé stack Ubuntu Server con Docker Compose, Nginx Alpine, PostgreSQL, Redis y Cloudflare Tunnel sin puertos expuestos.',
          'Configuré redes LAN/Wi-Fi, routers, switches, NAS y guías técnicas de resolución para usuarios finales.',
        ],
      },
      {
        role: 'Técnico de Soporte',
        company: 'Gi Group · Bogotá',
        period: 'Oct 2023 – Mar 2024',
        highlights: [
          'Audité logs de sincronización, conectividad de bases de datos y copias de seguridad periódicas en red.',
        ],
      },
    ],
    skills: [
      { group: 'Soporte TI e Identidad', items: 'N1/N2, ServiceNow, Jira Service Desk, Microsoft 365, Entra ID (Azure AD), SLAs, ITIL' },
      { group: 'CloudOps y Linux', items: 'Ubuntu Server, Docker Compose, Nginx, Cloudflare Zero Trust, GitHub Actions' },
      { group: 'Redes y Sistemas', items: 'TCP/IP, DNS, DHCP, VPN, Windows/Linux, Hardware, NAS' },
      { group: 'Scripting y Datos', items: 'PowerShell, Bash, Python, SQL, PostgreSQL, MySQL' },
    ],
    education: [
      'Ingeniería de Sistemas (7mo semestre) · CUN (2023 – 2027)',
      'Tecnólogo en Análisis y Desarrollo de Software · SENA (2025 – 2027)',
    ],
    projects: [
      {
        name: 'Homeserver Zero Trust',
        stack: 'Ubuntu Server, Docker Compose, Nginx, PostgreSQL, Cloudflare Tunnel',
        desc: '8 vCPU / 14 GiB RAM con 19 contenedores Docker, 4 backends, Nextcloud, BentoPDF y 0 puertos WAN abiertos.',
      },
      {
        name: 'Mesa de Ayuda TI y Activos',
        stack: 'ServiceNow, Jira Service Desk, Active Directory, Redes',
        desc: 'Centralización del inventario de equipos y mejora de tiempos de respuesta bajo métricas ITIL.',
      },
    ],
    sort_order: 3,
  },
];

/**
 * Tabla maestra `cv_entries`: una fila estructurada por item del CV,
 * separada por `section_type` (contacto, sobre_mi, experiencia, academico,
 * habilidad, proyecto, certificacion, idioma) y `role_scope` (todos, fullstack,
 * automation, cloud).
 */
const CV_ENTRIES_SEED = [
  // Contacto compartido
  {
    entry_key: 'contacto_principal',
    role_scope: 'todos',
    section_type: 'contacto',
    title: 'Jeison Molina',
    organization: 'Bogotá, Colombia',
    location: 'Remoto',
    summary: 'Bogotá, Colombia · Remoto · andreyyeisonmg@gmail.com · +57 350 549 8014',
    tags: ['andreyyeisonmg@gmail.com', '+57 350 549 8014', 'https://www.linkedin.com/in/jeison-molina12/', 'https://github.com/jeisonMolina21'],
    url: 'https://portafolio.markivo.site',
    sort_order: 1,
  },
  // Perfil profesional unificado (panorámico — 2 páginas en PDF Integral)
  {
    entry_key: 'sobre_mi_general',
    role_scope: 'general',
    section_type: 'sobre_mi',
    title: 'Desarrollador Full Stack, Automatización y Soporte TI',
    summary:
      'Desarrollador Full Stack, Automatización (Python/n8n) y Soporte TI especializado en diseño de aplicaciones web, APIs REST, pipelines ETL, integración de servicios y administración de infraestructura Linux. Trabajo con TypeScript, React, Astro, Next.js, Node.js (Fastify/Express), Prisma, Sequelize, PostgreSQL, MySQL, Python, Pandas, Power BI, n8n, Microsoft Graph API, Ollama, Microsoft 365, Entra ID (Azure AD), ServiceNow, Jira, Docker, Nginx y Cloudflare Tunnel. He entregado plataformas de carnetización QR (+5.000 usuarios), comercio electrónico y reservas con pagos en línea, automatización de reportes biométricos (+50.000 marcas/día) y soporte N1/N2 con cumplimiento SLA >95%.',
    url: '/cv-general.pdf',
    sort_order: 1,
  },
  // Perfil profesional por área (titular especializado; cargos base uniformes abajo)
  {
    entry_key: 'sobre_mi_fullstack',
    role_scope: 'fullstack',
    section_type: 'sobre_mi',
    title: 'Desarrollador Full Stack | React, Astro y Node.js',
    summary:
      'Desarrollador Full Stack enfocado en arquitectura de aplicaciones web, APIs REST tipadas y optimización de bases de datos relacionales. Trabajo con TypeScript, React, Astro, Next.js, Node.js (Fastify y Express), Prisma, Sequelize, Zod, OpenAPI/Swagger, JWT/RBAC, PostgreSQL, MySQL y SQLite, además de despliegue en Docker y CI/CD con GitHub Actions. He construido plataformas de carnetización digital (+5.000 usuarios), comercio electrónico, SaaS multiempresa con Mercado Pago y sistemas de reservas con pasarela Wompi.',
    url: '/cv-fullstack.pdf',
    sort_order: 1,
  },
  {
    entry_key: 'sobre_mi_automation',
    role_scope: 'automation',
    section_type: 'sobre_mi',
    title: 'Desarrollador Python y Automatización | Datos y Flujos',
    summary:
      'Desarrollador Python y Automatización especializado en pipelines ETL, scripts RPA, integración de APIs, flujos en n8n y agentes IA con Pandas, Excel, SQL, Power BI, Microsoft Graph API, Webhooks, Gemini y Ollama (modelos locales). Diseño procesos automatizados para limpieza y cruce de datos, gestión de identidades Microsoft 365 / Entra ID (Azure AD) y atención conversacional conectada a PostgreSQL y MySQL, reduciendo carga manual en reportes y tareas administrativas.',
    url: '/cv-automation.pdf',
    sort_order: 1,
  },
  {
    entry_key: 'sobre_mi_cloud',
    role_scope: 'cloud',
    section_type: 'sobre_mi',
    title: 'Soporte TI, Microsoft 365 y Servidores Linux',
    summary:
      'Especialista en Soporte TI (N1/N2), administración de Microsoft 365 / Entra ID (Azure AD) e infraestructura Linux. Experiencia en mesas de ayuda con ServiceNow, Jira Service Desk e ITIL, diagnóstico de redes TCP/IP, DNS, DHCP, VPN y Wi-Fi, scripting en PowerShell, Bash y Python, y operación de servidores Ubuntu con Docker Compose, Nginx, PostgreSQL, copias de seguridad y publicación por Cloudflare Tunnel sin abrir puertos públicos.',
    url: '/cv-helpdesk.pdf',
    sort_order: 1,
  },
  // Experiencia laboral: cargos base IDÉNTICOS entre los 4 PDFs; cambia el énfasis de viñetas
  // 1) Fullstack
  {
    entry_key: 'exp_horizonte_fullstack',
    role_scope: 'fullstack',
    section_type: 'experiencia',
    title: 'Auxiliar de Tecnología',
    organization: 'Fundación Universitaria Horizonte',
    location: 'Bogotá',
    period_label: 'Jul 2025 – Dic 2026',
    start_date: '2025-07-01',
    end_date: '2026-12-31',
    is_current: false,
    highlights: [
      'Diseñé y desarrollé la plataforma institucional de carnetización digital con códigos QR (React, Node.js/Express, PostgreSQL/MySQL), incluyendo autenticación JWT y control de acceso por roles para más de 5.000 usuarios.',
      'Optimicé vistas, consultas complejas e índices en base de datos para los módulos de mayor tráfico, reduciendo en 40% los tiempos de respuesta en consultas críticas.',
      'Integré Microsoft Graph API y Entra ID (Azure AD) para sincronizar y administrar más de 500 cuentas institucionales, además de automatizar el procesamiento diario de +50.000 registros de asistencia.',
    ],
    tags: ['React', 'Node.js', 'PostgreSQL'],
    sort_order: 1,
  },
  {
    entry_key: 'exp_freelance_fullstack',
    role_scope: 'fullstack',
    section_type: 'experiencia',
    title: 'Desarrollador Fullstack y Automatización',
    organization: 'Freelance',
    location: 'Remoto',
    period_label: 'Abr 2024 – Actualidad',
    start_date: '2024-04-01',
    end_date: null,
    is_current: true,
    highlights: [
      'Construí tres plataformas web completas: Marketify (Fastify, Prisma, OpenAPI, JWT y tests), CoreCredential (SaaS multiempresa con Mercado Pago y CI/CD en GitHub Actions) y Guamal (Astro, Fastify, Wompi cifrado, RBAC y chat IA en n8n).',
      'Reestructuré esquemas, índices y procedimientos almacenados en PostgreSQL y MySQL, acelerando en 60% la generación de reportes y consultas analíticas.',
    ],
    tags: ['React', 'Astro', 'Node.js', 'MySQL'],
    sort_order: 2,
  },
  {
    entry_key: 'exp_gigroup_fullstack',
    role_scope: 'fullstack',
    section_type: 'experiencia',
    title: 'Técnico de Soporte',
    organization: 'Gi Group',
    location: 'Bogotá',
    period_label: 'Oct 2023 – Mar 2024',
    start_date: '2023-10-01',
    end_date: '2024-03-31',
    is_current: false,
    highlights: [
      'Desarrollé scripts de integración en Python y SQL con registros estructurados para sincronizar datos entre sistemas operativos, elevando en 30% la estabilidad de los lotes.',
    ],
    tags: ['Python', 'SQL', 'Power BI'],
    sort_order: 3,
  },
  // 2) Automation
  {
    entry_key: 'exp_horizonte_automation',
    role_scope: 'automation',
    section_type: 'experiencia',
    title: 'Auxiliar de Tecnología',
    organization: 'Fundación Universitaria Horizonte',
    location: 'Bogotá',
    period_label: 'Jul 2025 – Dic 2026',
    start_date: '2025-07-01',
    end_date: '2026-12-31',
    is_current: false,
    highlights: [
      'Desarrollé el pipeline ETL biométrico Kairós en Python y Pandas (empaquetado con PyInstaller) para limpiar y consolidar más de 50.000 marcas diarias en Excel, ahorrando hasta 12 días manuales al mes.',
      'Implementé flujos en n8n integrados con Microsoft Graph API y Entra ID (Azure AD) para automatizar el alta, verificación y actualización de más de 500 cuentas institucionales, eliminando 70% de las validaciones manuales.',
      'Participé en el desarrollo de la plataforma institucional de carnetización digital con códigos QR (React, Node.js y SQL) utilizada por más de 5.000 usuarios.',
    ],
    tags: ['Python', 'Pandas', 'n8n'],
    sort_order: 1,
  },
  {
    entry_key: 'exp_freelance_automation',
    role_scope: 'automation',
    section_type: 'experiencia',
    title: 'Desarrollador Fullstack y Automatización',
    organization: 'Freelance',
    location: 'Remoto',
    period_label: 'Abr 2024 – Actualidad',
    start_date: '2024-04-01',
    end_date: null,
    is_current: true,
    highlights: [
      'Creé herramientas en Python y scripts RPA para migrar archivos Excel hacia MySQL y validar datos automáticamente, reduciendo en 60% el tiempo dedicado a tareas repetitivas.',
      'Desplegué en Ubuntu Server un stack con Docker Compose, n8n, PostgreSQL y 4 modelos locales Ollama (Qwen 2.5 y DeepSeek R1) publicado por Cloudflare Tunnel para ejecutar flujos asíncronos y webhooks.',
    ],
    tags: ['Python', 'n8n', 'Ollama'],
    sort_order: 2,
  },
  {
    entry_key: 'exp_gigroup_automation',
    role_scope: 'automation',
    section_type: 'experiencia',
    title: 'Técnico de Soporte',
    organization: 'Gi Group',
    location: 'Bogotá',
    period_label: 'Oct 2023 – Mar 2024',
    start_date: '2023-10-01',
    end_date: '2024-03-31',
    is_current: false,
    highlights: [
      'Automaticé la extracción, limpieza y carga de información hacia MySQL y Power BI con Python, acortando en 50% el tiempo de entrega de reportes ejecutivos.',
    ],
    tags: ['Python', 'Power BI'],
    sort_order: 3,
  },
  // 3) Soporte TI, Microsoft 365 y Servidores
  {
    entry_key: 'exp_horizonte_cloud',
    role_scope: 'cloud',
    section_type: 'experiencia',
    title: 'Auxiliar de Tecnología',
    organization: 'Fundación Universitaria Horizonte',
    location: 'Bogotá',
    period_label: 'Jul 2025 – Dic 2026',
    start_date: '2025-07-01',
    end_date: '2026-12-31',
    is_current: false,
    highlights: [
      'Atendí y resolví más de 100 solicitudes técnicas mensuales de nivel N1/N2 en ServiceNow y Jira Service Desk, gestionando incidentes de hardware, software y accesos con cumplimiento SLA superior al 95%.',
      'Administré usuarios, grupos, licencias y políticas de acceso para más de 500 cuentas en Microsoft 365 y Microsoft Entra ID (Azure AD), automatizando verificaciones con n8n y Graph API (-70% gestión manual).',
      'Diagnostiqué y restablecí fallas de redes cableadas, Wi-Fi, VPN, DNS, DHCP y equipos en oficinas y aulas académicas, brindando respaldo técnico además a los sistemas internos de la institución.',
    ],
    tags: ['ServiceNow', 'Microsoft 365', 'Entra ID'],
    sort_order: 1,
  },
  {
    entry_key: 'exp_freelance_cloud',
    role_scope: 'cloud',
    section_type: 'experiencia',
    title: 'Desarrollador Fullstack y Automatización',
    organization: 'Freelance',
    location: 'Remoto',
    period_label: 'Abr 2024 – Actualidad',
    start_date: '2024-04-01',
    end_date: null,
    is_current: true,
    highlights: [
      'Administro un servidor Ubuntu con 19 contenedores Docker, Nginx, PostgreSQL, Redis, n8n y Ollama, aplicando límites de memoria y publicando servicios únicamente por Cloudflare Tunnel sin abrir puertos del router.',
      'Configuro redes LAN/Wi-Fi, routers, rutinas periódicas de respaldo y guías técnicas de diagnóstico y uso para clientes y usuarios finales.',
    ],
    tags: ['Linux', 'Docker', 'Cloudflare Tunnel'],
    sort_order: 2,
  },
  {
    entry_key: 'exp_gigroup_cloud',
    role_scope: 'cloud',
    section_type: 'experiencia',
    title: 'Técnico de Soporte',
    organization: 'Gi Group',
    location: 'Bogotá',
    period_label: 'Oct 2023 – Mar 2024',
    start_date: '2023-10-01',
    end_date: '2024-03-31',
    is_current: false,
    highlights: [
      'Supervisé logs de sincronización, conectividad de bases de datos SQL, estado de tareas programadas y copias de seguridad periódicas para responder ante fallos operativos.',
    ],
    tags: ['Backups', 'Bases de datos'],
    sort_order: 3,
  },
  // Formación académica compartida (fechas confirmadas y estado explícito)
  {
    entry_key: 'acad_cun',
    role_scope: 'todos',
    section_type: 'academico',
    title: 'Ingeniería de Sistemas (7.° semestre, en curso)',
    organization: 'Corporación Unificada Nacional (CUN)',
    location: 'Bogotá, Colombia',
    period_label: '2023 – 2027',
    start_date: '2023-01-01',
    end_date: '2027-12-31',
    is_current: true,
    summary: 'Arquitectura de software, redes de computadoras, bases de datos y seguridad informática.',
    sort_order: 1,
  },
  {
    entry_key: 'acad_sena',
    role_scope: 'todos',
    section_type: 'academico',
    title: 'Tecnólogo en Análisis y Desarrollo de Software (en curso)',
    organization: 'Servicio Nacional de Aprendizaje (SENA)',
    location: 'Bogotá, Colombia',
    period_label: '2025 – 2027',
    start_date: '2025-01-01',
    end_date: '2027-12-31',
    is_current: true,
    summary: 'Ciclo de vida del software, desarrollo web, pruebas y modelado relacional.',
    sort_order: 2,
  },
  // Habilidades reducidas y separadas por función
  { entry_key: 'skill_fs_lenguajes', role_scope: 'fullstack', section_type: 'habilidad', title: 'Lenguajes', tags: ['TypeScript', 'JavaScript', 'Python', 'SQL'], sort_order: 1 },
  { entry_key: 'skill_fs_frontend', role_scope: 'fullstack', section_type: 'habilidad', title: 'Web y APIs', tags: ['React', 'Astro', 'Next.js', 'Node.js', 'Fastify', 'Express', 'REST', 'OpenAPI'], sort_order: 2 },
  { entry_key: 'skill_fs_backend', role_scope: 'fullstack', section_type: 'habilidad', title: 'Datos y DevOps', tags: ['PostgreSQL', 'MySQL', 'Prisma', 'Sequelize', 'JWT', 'Zod', 'Docker', 'Git'], sort_order: 3 },
  { entry_key: 'skill_fs_datos', role_scope: 'fullstack', section_type: 'habilidad', title: 'Datos y DevOps', tags: [], sort_order: 4, is_active: false },

  { entry_key: 'skill_auto_lenguajes', role_scope: 'automation', section_type: 'habilidad', title: 'Lenguajes', tags: ['Python', 'SQL', 'JavaScript', 'PowerShell'], sort_order: 1 },
  { entry_key: 'skill_auto_etl', role_scope: 'automation', section_type: 'habilidad', title: 'ETL y datos', tags: ['Pandas', 'Excel', 'Power BI', 'ETL', 'RPA', 'PyInstaller'], sort_order: 2 },
  { entry_key: 'skill_auto_ia', role_scope: 'automation', section_type: 'habilidad', title: 'Automatización e IA', tags: ['n8n', 'Graph API', 'Webhooks', 'Gemini', 'Ollama', 'PostgreSQL'], sort_order: 3 },
  { entry_key: 'skill_auto_devops', role_scope: 'automation', section_type: 'habilidad', title: 'Automatización e IA', tags: [], sort_order: 4, is_active: false },

  { entry_key: 'skill_cloud_soporte', role_scope: 'cloud', section_type: 'habilidad', title: 'Soporte e identidad', tags: ['N1/N2', 'ServiceNow', 'Jira', 'Microsoft 365', 'Entra ID (Azure AD)', 'ITIL'], sort_order: 1 },
  { entry_key: 'skill_cloud_linux', role_scope: 'cloud', section_type: 'habilidad', title: 'Infraestructura', tags: ['Ubuntu Server', 'Docker', 'Nginx', 'Cloudflare Tunnel', 'CI/CD'], sort_order: 2 },
  { entry_key: 'skill_cloud_redes', role_scope: 'cloud', section_type: 'habilidad', title: 'Redes y scripts', tags: ['TCP/IP', 'DNS', 'DHCP', 'VPN', 'Wi-Fi', 'PowerShell', 'Bash', 'Python'], sort_order: 3 },
  { entry_key: 'skill_cloud_scripting', role_scope: 'cloud', section_type: 'habilidad', title: 'Redes y scripts', tags: [], sort_order: 4, is_active: false },
  // Proyectos separados por área (Integral reúne los 8 proyectos principales en 2 páginas)
  // Fullstack: web y APIs
  {
    entry_key: 'proj_fs_marketify',
    role_scope: 'fullstack',
    section_type: 'proyecto',
    title: 'Marketify',
    summary: 'Tienda virtual desacoplada con React/Vite, Fastify, Prisma, SQLite, Zod y JWT. Incluye catálogo, carrito, roles, Helmet, rate limiting, documentación OpenAPI/Swagger y pruebas automatizadas. Ver GitHub.',
    tags: ['React', 'Fastify', 'Prisma'],
    url: 'https://github.com/jeisonMolina21/Marketify',
    sort_order: 1,
  },
  {
    entry_key: 'proj_fs_corecredential',
    role_scope: 'fullstack',
    section_type: 'proyecto',
    title: 'CoreCredential',
    summary: 'SaaS multiempresa para diseñar, emitir y validar carnets digitales con QR único (React, Express, Sequelize, MySQL, Joi). Integra pagos con Mercado Pago, caché, tareas programadas, logs Winston y CI/CD por GitHub Actions. Ver GitHub.',
    tags: ['React', 'Express', 'MySQL'],
    url: 'https://github.com/jeisonMolina21/CoreCredencialFront',
    sort_order: 2,
  },
  {
    entry_key: 'proj_fs_guamal',
    role_scope: 'fullstack',
    section_type: 'proyecto',
    title: 'Guamal (Villa MCJ)',
    summary: 'Plataforma de reservas de cabañas con Astro, React, Fastify, Zod y MySQL. Integra pasarela Wompi cifrada desde panel administrativo, control RBAC, revocación de tokens, vista móvil y concierge IA en n8n. Ver caso.',
    tags: ['Astro', 'Fastify', 'MySQL'],
    url: 'https://portafolio.markivo.site/proyectos/guamal',
    sort_order: 3,
  },
  {
    entry_key: 'proj_fs_portafolio',
    role_scope: 'fullstack',
    section_type: 'proyecto',
    title: 'Portafolio Web y API',
    summary: 'Sitio Astro y API Next.js conectados a PostgreSQL sin datos quemados en frontend. Almacena imágenes en PostgreSQL (BYTEA con ETag/304), genera PDFs ATS con PDFKit y aplica SEO técnico y GEO. Ver caso.',
    tags: ['Astro', 'Next.js', 'PostgreSQL'],
    url: 'https://portafolio.markivo.site/proyectos',
    sort_order: 4,
  },
  // Automatización: ETL, n8n, agentes e IA local
  {
    entry_key: 'proj_auto_kairos',
    role_scope: 'automation',
    section_type: 'proyecto',
    title: 'Kairós',
    summary: 'Aplicación de escritorio en Python y Pandas empaquetada con PyInstaller (.exe) para limpiar, validar y consolidar más de 50.000 marcas biométricas diarias en Excel sin requerir Python instalado. Ver GitHub.',
    tags: ['Python', 'Pandas', 'Excel'],
    url: 'https://github.com/jeisonMolina21/kairos-1.1',
    sort_order: 1,
  },
  {
    entry_key: 'proj_auto_n8n',
    role_scope: 'automation',
    section_type: 'proyecto',
    title: 'Agentes y flujos n8n',
    summary: 'Orquestación de 6 flujos activos en n8n (129 nodos) conectados a PostgreSQL y Microsoft Graph API: verificación académica M365, agente de carrera y empleo, concierge web, Typebot y proxy de medios en Google Drive. Ver caso.',
    tags: ['n8n', 'Graph API', 'PostgreSQL'],
    url: 'https://portafolio.markivo.site/proyectos/homeserver-ia',
    sort_order: 2,
  },
  {
    entry_key: 'proj_auto_concierge',
    role_scope: 'automation',
    section_type: 'proyecto',
    title: 'Concierge IA y Typebot (Villa MCJ)',
    summary: 'Asistente conversacional de reservas construido con n8n, Gemini y Typebot. Interpreta fechas y huéspedes en español natural, consulta disponibilidad real en PostgreSQL y mantiene respaldo directo en la API. Ver caso.',
    tags: ['n8n', 'Gemini', 'Typebot'],
    url: 'https://portafolio.markivo.site/proyectos/guamal',
    sort_order: 3,
  },
  {
    entry_key: 'proj_auto_homeserver',
    role_scope: 'automation',
    section_type: 'proyecto',
    title: 'IA local con Ollama',
    summary: 'Entorno de inferencia local en Ubuntu Server con Docker Compose y 4 modelos Ollama (Qwen 2.5 y DeepSeek R1) integrado con n8n y PostgreSQL para procesamiento de texto y flujos automáticos sin APIs externas. Ver caso.',
    tags: ['Ollama', 'Docker', 'n8n'],
    url: 'https://portafolio.markivo.site/proyectos/homeserver-ia',
    sort_order: 4,
  },
  // Soporte TI / CloudOps: infraestructura, redes, despliegue y seguridad
  {
    entry_key: 'proj_cloud_homeserver',
    role_scope: 'cloud',
    section_type: 'proyecto',
    title: 'Homeserver Linux',
    summary: 'Servidor Ubuntu (8 vCPU / 14 GiB RAM) operando 19 contenedores Docker (PostgreSQL, MariaDB, Redis, Nginx, n8n, Ollama, Typebot, Nextcloud, BentoPDF) con límites de recursos y acceso privado mediante Cloudflare Tunnel. Ver caso.',
    tags: ['Linux', 'Docker', 'Nginx', 'Cloudflare Tunnel'],
    url: 'https://portafolio.markivo.site/proyectos/homeserver-ia',
    sort_order: 1,
  },
  {
    entry_key: 'proj_cloud_helpdesk',
    role_scope: 'cloud',
    section_type: 'proyecto',
    title: 'Plataforma web y despliegue',
    summary: 'Arquitectura Astro, Next.js y PostgreSQL con cabeceras de seguridad en Nginx, despliegue automatizado vía Git timer con guardas de carga/RAM, almacenamiento multimedia con ETag y documentación técnica centralizada. Ver caso.',
    tags: ['Astro', 'PostgreSQL', 'Linux'],
    url: 'https://portafolio.markivo.site/proyectos',
    sort_order: 2,
  },
  {
    entry_key: 'proj_cloud_driveproxy',
    role_scope: 'cloud',
    section_type: 'proyecto',
    title: 'Proxy de medios e integraciones',
    summary: 'Flujo proxy de 9 nodos en n8n sobre Docker que entrega recursos alojados en Google Drive vía API y gestiona integraciones de correo y webhooks manteniendo credenciales aisladas dentro del entorno del servidor. Ver caso.',
    tags: ['n8n', 'Docker', 'Drive API'],
    url: 'https://portafolio.markivo.site/proyectos/homeserver-ia',
    sort_order: 3,
  },
  // Idiomas verificados
  {
    entry_key: 'lang_es',
    role_scope: 'todos',
    section_type: 'idioma',
    title: 'Español',
    period_label: 'Nativo',
    sort_order: 10,
  },
  {
    entry_key: 'lang_en',
    role_scope: 'todos',
    section_type: 'idioma',
    title: 'Inglés',
    organization: 'En formación',
    period_label: 'Básico (A1, en formación)',
    start_date: '2026-09-01',
    is_current: true,
    sort_order: 11,
  },
];

async function runSeed() {
  const pool = createPgPool();
  const client = await pool.connect();

  try {
    const schemaSql = fs.readFileSync(path.join(__dirname, '../database/schema.pg.sql'), 'utf8');
    await client.query('BEGIN');
    await client.query(schemaSql);

    // Archiva suavemente (is_active = false, sin borrar) filas legacy duplicadas previas a v2
    await client.query(`UPDATE projects SET is_active = false WHERE slug IS NULL`);
    await client.query(
      `UPDATE experience SET is_active = false
       WHERE (company, role, period) NOT IN (
         SELECT unnest($1::text[]), unnest($2::text[]), unnest($3::text[])
       )`,
      [
        EXPERIENCE_SEED.map((e) => e.company),
        EXPERIENCE_SEED.map((e) => e.role),
        EXPERIENCE_SEED.map((e) => e.period),
      ]
    );
    await client.query(
      `UPDATE education SET is_active = false
       WHERE (institution, degree) NOT IN (
         SELECT unnest($1::text[]), unnest($2::text[])
       )`,
      [EDUCATION_SEED.map((e) => e.institution), EDUCATION_SEED.map((e) => e.degree)]
    );
    // Elimina keys placeholder antiguas y el compuesto typebot-proxy reemplazado por flujos reales de n8n_db
    await client.query(
      `DELETE FROM agent_workflows WHERE workflow_key IN ('orchestrator', 'jobs', 'academic', 'typebot-proxy')`
    );

    // 1. Perfil principal (id = 1)
    await client.query(
      `INSERT INTO profile_settings (
        id, full_name, title_es, title_en, bio_es, bio_en, location, whatsapp, email,
        linkedin, github, image_url, cv_backend_url, cv_automation_url, cv_helpdesk_url,
        site_url, site_host, seo_title, seo_description, og_image_url
      ) VALUES (1,$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)
      ON CONFLICT (id) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        title_es = EXCLUDED.title_es,
        title_en = EXCLUDED.title_en,
        bio_es = EXCLUDED.bio_es,
        bio_en = EXCLUDED.bio_en,
        location = EXCLUDED.location,
        whatsapp = EXCLUDED.whatsapp,
        email = EXCLUDED.email,
        linkedin = EXCLUDED.linkedin,
        github = EXCLUDED.github,
        image_url = EXCLUDED.image_url,
        cv_backend_url = EXCLUDED.cv_backend_url,
        cv_automation_url = EXCLUDED.cv_automation_url,
        cv_helpdesk_url = EXCLUDED.cv_helpdesk_url,
        site_url = EXCLUDED.site_url,
        site_host = EXCLUDED.site_host,
        seo_title = EXCLUDED.seo_title,
        seo_description = EXCLUDED.seo_description,
        og_image_url = EXCLUDED.og_image_url`,
      [
        PROFILE_SEED.full_name,
        PROFILE_SEED.title_es,
        PROFILE_SEED.title_en,
        PROFILE_SEED.bio_es,
        PROFILE_SEED.bio_en,
        PROFILE_SEED.location,
        PROFILE_SEED.whatsapp,
        PROFILE_SEED.email,
        PROFILE_SEED.linkedin,
        PROFILE_SEED.github,
        PROFILE_SEED.image_url,
        PROFILE_SEED.cv_backend_url,
        PROFILE_SEED.cv_automation_url,
        PROFILE_SEED.cv_helpdesk_url,
        PROFILE_SEED.site_url,
        PROFILE_SEED.site_host,
        PROFILE_SEED.seo_title,
        PROFILE_SEED.seo_description,
        PROFILE_SEED.og_image_url,
      ]
    );

    // 2. Metricas
    for (const m of METRICS_SEED) {
      await client.query(
        `INSERT INTO portfolio_metrics (metric_key, value, label, sort_order, is_active)
         VALUES ($1,$2,$3,$4,true)
         ON CONFLICT (metric_key) DO UPDATE SET
           value = EXCLUDED.value,
           label = EXCLUDED.label,
           sort_order = EXCLUDED.sort_order,
           is_active = true`,
        [m.metric_key, m.value, m.label, m.sort_order]
      );
    }

    // 3. Experiencia
    for (const e of EXPERIENCE_SEED) {
      await client.query(
        `INSERT INTO experience (company, role, period, description, skills, location, lang, sort_order, is_active)
         VALUES ($1,$2,$3,$4,$5,$6,'es',$7,true)
         ON CONFLICT (company, role, period) DO UPDATE SET
           description = EXCLUDED.description,
           skills = EXCLUDED.skills,
           location = EXCLUDED.location,
           sort_order = EXCLUDED.sort_order,
           is_active = true`,
        [e.company, e.role, e.period, e.description, e.skills, e.location, e.sort_order]
      );
    }

    // 4. Educacion
    for (const ed of EDUCATION_SEED) {
      await client.query(
        `INSERT INTO education (institution, degree, period, description, lang, sort_order, is_active)
         VALUES ($1,$2,$3,$4,'es',$5,true)
         ON CONFLICT (institution, degree) DO UPDATE SET
           period = EXCLUDED.period,
           description = EXCLUDED.description,
           sort_order = EXCLUDED.sort_order,
           is_active = true`,
        [ed.institution, ed.degree, ed.period, ed.description, ed.sort_order]
      );
    }

    // 5. Skills
    for (const [name, category] of SKILLS_SEED) {
      await client.query(
        `INSERT INTO skills (name, category)
         VALUES ($1,$2)
         ON CONFLICT (name) DO UPDATE SET category = EXCLUDED.category`,
        [name, category]
      );
    }

    // 6. Proyectos
    for (const p of PROJECTS_SEED) {
      await client.query(
        `INSERT INTO projects (
          slug, title, category, category_label, year, featured, span, description,
          tagline, stack_line, challenge, action, result, image_url, github_url,
          tech_stack, seo_title, seo_description, images, architecture_steps,
          learnings, technologies, repos, lang, sort_order, is_active
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19::jsonb,$20::jsonb,$21::jsonb,$22::jsonb,$23::jsonb,'es',$24,true)
        ON CONFLICT (slug) WHERE slug IS NOT NULL DO UPDATE SET
          title = EXCLUDED.title,
          category = EXCLUDED.category,
          category_label = EXCLUDED.category_label,
          year = EXCLUDED.year,
          featured = EXCLUDED.featured,
          span = EXCLUDED.span,
          description = EXCLUDED.description,
          tagline = EXCLUDED.tagline,
          stack_line = EXCLUDED.stack_line,
          challenge = EXCLUDED.challenge,
          action = EXCLUDED.action,
          result = EXCLUDED.result,
          image_url = EXCLUDED.image_url,
          github_url = EXCLUDED.github_url,
          tech_stack = EXCLUDED.tech_stack,
          seo_title = EXCLUDED.seo_title,
          seo_description = EXCLUDED.seo_description,
          images = EXCLUDED.images,
          architecture_steps = EXCLUDED.architecture_steps,
          learnings = EXCLUDED.learnings,
          technologies = EXCLUDED.technologies,
          repos = EXCLUDED.repos,
          sort_order = EXCLUDED.sort_order,
          is_active = true`,
        [
          p.slug,
          p.title,
          p.category,
          p.category_label,
          p.year,
          p.featured,
          p.span,
          p.description,
          p.tagline,
          p.stack_line,
          p.challenge,
          p.action,
          p.result,
          p.image_url,
          p.github_url,
          p.tech_stack,
          p.seo_title,
          p.seo_description,
          JSON.stringify(p.images),
          JSON.stringify(p.architecture_steps),
          JSON.stringify(p.learnings),
          JSON.stringify(p.technologies),
          JSON.stringify(p.repos),
          p.sort_order,
        ]
      );
    }

    // 7. Workflows / Agentes del homeserver
    for (const a of AGENTS_SEED) {
      await client.query(
        `INSERT INTO agent_workflows (
          workflow_key, tab_label, title, summary, category, status, filename,
          latency, nodes, stats, payload, sort_order, is_active, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,$11,$12,true,now())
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
          is_active = true,
          updated_at = now()`,
        [
          a.workflow_key,
          a.tab_label,
          a.title,
          a.summary,
          a.category,
          a.status,
          a.filename,
          a.latency,
          JSON.stringify(a.nodes),
          JSON.stringify(a.stats),
          a.payload,
          a.sort_order,
        ]
      );
    }

    // 8. Indice de repositorios
    for (const r of ARCHIVE_REPOS_SEED) {
      await client.query(
        `INSERT INTO archive_repos (name, summary, language, links, sort_order, is_active)
         VALUES ($1,$2,$3,$4::jsonb,$5,true)
         ON CONFLICT (name) DO UPDATE SET
           summary = EXCLUDED.summary,
           language = EXCLUDED.language,
           links = EXCLUDED.links,
           sort_order = EXCLUDED.sort_order,
           is_active = true`,
        [r.name, r.summary, r.language, JSON.stringify(r.links), r.sort_order]
      );
    }

    // 9. Documentos CV ATS
    for (const cv of CV_DOCUMENTS_SEED) {
      await client.query(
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
          updated_at = now()`,
        [
          cv.role_key,
          cv.label,
          cv.headline,
          cv.location_line,
          cv.summary,
          cv.file_url,
          cv.download_name,
          JSON.stringify(cv.experience),
          JSON.stringify(cv.skills),
          JSON.stringify(cv.education),
          JSON.stringify(cv.projects),
          cv.sort_order,
        ]
      );
    }

    // 10. Tabla maestra unificada del CV (cv_entries)
    for (const entry of CV_ENTRIES_SEED) {
      await client.query(
        `INSERT INTO cv_entries (
          entry_key, role_scope, section_type, title, organization, location,
          period_label, start_date, end_date, is_current, summary, highlights,
          tags, url, sort_order, is_active, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13::jsonb,$14,$15,$16,now())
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
          updated_at = now()`,
        [
          entry.entry_key,
          entry.role_scope,
          entry.section_type,
          entry.title,
          entry.organization ?? null,
          entry.location ?? null,
          entry.period_label ?? null,
          entry.start_date ?? null,
          entry.end_date ?? null,
          Boolean(entry.is_current),
          entry.summary ?? null,
          JSON.stringify(entry.highlights ?? []),
          JSON.stringify(entry.tags ?? []),
          entry.url ?? null,
          entry.sort_order ?? 0,
          entry.is_active !== false,
        ]
      );
    }

    await client.query('COMMIT');
    console.log('Seed PostgreSQL completado correctamente.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error ejecutando seed PostgreSQL:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

runSeed();
