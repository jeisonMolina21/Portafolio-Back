/**
 * @fileoverview Datos estructurados de hojas de vida por perfil (ES / EN) alineados
 * a los hechos verificados del portafolio y repositorios reales de GitHub.
 */

export interface CvRoleDetail {
  title: string;
  bio: string;
  skills: { name: string; category: string }[];
  experience: {
    company: string;
    role: string;
    period: string;
    description: string;
  }[];
  projects: {
    title: string;
    tech_stack: string;
    description: string;
  }[];
}

export const roleCvData: Record<string, Record<string, CvRoleDetail>> = {
  fullstack: {
    es: {
      title: 'Desarrollador Full Stack | React 19, Astro, Fastify 5 y SQL',
      bio: 'Desarrollador Full Stack con 2.5 años de experiencia construyendo aplicaciones web y APIs REST tipadas con React 19, Astro, Node.js (Fastify 5 y Express), TypeScript, PostgreSQL, MySQL y SQLite. Enfocado en arquitectura limpia, validación con Zod, seguridad JWT/OAuth2 y despliegues en Docker.',
      skills: [
        { name: 'TypeScript', category: 'Lenguajes' },
        { name: 'JavaScript (ES6+)', category: 'Lenguajes' },
        { name: 'Python', category: 'Lenguajes' },
        { name: 'SQL', category: 'Lenguajes' },
        { name: 'React 19', category: 'Frontend' },
        { name: 'Astro 6/7', category: 'Frontend' },
        { name: 'Next.js', category: 'Frontend' },
        { name: 'Tailwind CSS 4', category: 'Frontend' },
        { name: 'HTML5 / CSS3', category: 'Frontend' },
        { name: 'Node.js', category: 'Backend' },
        { name: 'Fastify 5', category: 'Backend' },
        { name: 'Express', category: 'Backend' },
        { name: 'REST APIs & OpenAPI', category: 'Backend' },
        { name: 'Zod / Prisma / Sequelize', category: 'Backend' },
        { name: 'JWT & OAuth2', category: 'Backend' },
        { name: 'PostgreSQL', category: 'Bases de Datos' },
        { name: 'MySQL / MariaDB', category: 'Bases de Datos' },
        { name: 'SQLite', category: 'Bases de Datos' },
        { name: 'SQL Server', category: 'Bases de Datos' },
        { name: 'Docker', category: 'DevOps y Herramientas' },
        { name: 'Nginx', category: 'DevOps y Herramientas' },
        { name: 'Git & GitHub', category: 'DevOps y Herramientas' },
        { name: 'Linux (Ubuntu Server)', category: 'DevOps y Herramientas' },
      ],
      experience: [
        {
          company: 'Fundación Universitaria Horizonte · Bogotá',
          role: 'Desarrollador Fullstack, Automatización y Soporte TI',
          period: 'Jul 2025 – Mar 2026',
          description: `- Arquitecté la plataforma de carnetización digital (React, Node.js/Express, PostgreSQL/MySQL) con JWT y RBAC para más de 5.000 usuarios.
- Integré Microsoft Graph API y Azure AD para sincronizar y aprovisionar más de 500 cuentas institucionales.
- Optimicé vistas y consultas críticas de base de datos reduciendo tiempos de respuesta en un 40%.`,
        },
        {
          company: 'Freelance · Remoto',
          role: 'Desarrollador Fullstack y Backend',
          period: 'Abr 2024 – Actualidad',
          description: `- Construí Marketify con React 19, TypeScript, Fastify 5, Prisma, SQLite, Zod y 10 rutas REST documentadas en OpenAPI/Swagger.
- Desarrollé CoreCredential (SaaS multi-tenant de carnets QR con Express, Sequelize, MySQL y Mercado Pago) y Guamal (Astro 7 + Fastify 5).
- Creé índices y procedimientos almacenados acelerando reportes SQL en un 60%.`,
        },
        {
          company: 'Gi Group · Bogotá',
          role: 'Ingeniero de Integraciones y Automatización',
          period: 'Oct 2023 – Mar 2024',
          description: `- Desarrollé scripts de integración en Python y SQL para sincronización empresarial con logs estructurados (+30% estabilidad).`,
        },
      ],
      projects: [
        {
          title: 'Marketify',
          tech_stack: 'React 19, TypeScript, Fastify 5, Prisma, SQLite, Zod, Swagger UI',
          description:
            'E-commerce tipado con catálogo, carrito, RBAC, cotizaciones y webhooks documentados en OpenAPI.',
        },
        {
          title: 'CoreCredential',
          tech_stack: 'React 19, Express, Sequelize, MySQL, JWT, Mercado Pago',
          description:
            'SaaS multi-tenant para diseñar, emitir y validar carnets digitales con códigos QR únicos.',
        },
      ],
    },
    en: {
      title: 'Full Stack Developer | React 19, Astro, Fastify 5 & SQL',
      bio: 'Full Stack Developer with 2.5 years of experience building typed web applications and REST APIs with React 19, Astro, Node.js (Fastify 5 & Express), TypeScript, PostgreSQL, MySQL, and SQLite. Focused on clean architecture, Zod validation, JWT/OAuth2 security, and Docker deployments.',
      skills: [
        { name: 'TypeScript', category: 'Languages' },
        { name: 'JavaScript (ES6+)', category: 'Languages' },
        { name: 'Python', category: 'Languages' },
        { name: 'SQL', category: 'Languages' },
        { name: 'React 19', category: 'Frontend' },
        { name: 'Astro 6/7', category: 'Frontend' },
        { name: 'Next.js', category: 'Frontend' },
        { name: 'Tailwind CSS 4', category: 'Frontend' },
        { name: 'Node.js', category: 'Backend' },
        { name: 'Fastify 5', category: 'Backend' },
        { name: 'Express', category: 'Backend' },
        { name: 'REST APIs & OpenAPI', category: 'Backend' },
        { name: 'Zod / Prisma / Sequelize', category: 'Backend' },
        { name: 'JWT & OAuth2', category: 'Backend' },
        { name: 'PostgreSQL', category: 'Databases' },
        { name: 'MySQL / MariaDB', category: 'Databases' },
        { name: 'SQLite', category: 'Databases' },
        { name: 'SQL Server', category: 'Databases' },
        { name: 'Docker', category: 'DevOps & Tools' },
        { name: 'Nginx', category: 'DevOps & Tools' },
        { name: 'Git & GitHub', category: 'DevOps & Tools' },
        { name: 'Linux (Ubuntu Server)', category: 'DevOps & Tools' },
      ],
      experience: [
        {
          company: 'Fundación Universitaria Horizonte · Bogotá',
          role: 'Full Stack Developer, Automation & IT Support',
          period: 'Jul 2025 – Mar 2026',
          description: `- Architected the digital ID platform (React, Node.js/Express, PostgreSQL/MySQL) with JWT and RBAC for 5,000+ users.
- Integrated Microsoft Graph API and Azure AD to sync and provision 500+ institutional accounts.
- Optimized critical database views and queries, reducing response latency by 40%.`,
        },
        {
          company: 'Freelance · Remote',
          role: 'Full Stack & Backend Developer',
          period: 'Apr 2024 – Present',
          description: `- Built Marketify with React 19, TypeScript, Fastify 5, Prisma, SQLite, Zod, and 10 OpenAPI/Swagger REST routes.
- Developed CoreCredential (multi-tenant QR ID SaaS using Express, Sequelize, MySQL, and Mercado Pago) and Guamal (Astro 7 + Fastify 5).
- Created indexes and stored procedures accelerating SQL reports by 60%.`,
        },
        {
          company: 'Gi Group · Bogotá',
          role: 'Integrations & Automation Engineer',
          period: 'Oct 2023 – Mar 2024',
          description: `- Developed Python and SQL integration scripts with structured logging (+30% batch stability).`,
        },
      ],
      projects: [
        {
          title: 'Marketify',
          tech_stack: 'React 19, TypeScript, Fastify 5, Prisma, SQLite, Zod, Swagger UI',
          description:
            'Typed e-commerce platform with catalog, cart, RBAC, quotes, and webhooks documented in OpenAPI.',
        },
        {
          title: 'CoreCredential',
          tech_stack: 'React 19, Express, Sequelize, MySQL, JWT, Mercado Pago',
          description:
            'Multi-tenant SaaS for designing, issuing, and validating digital ID cards with unique QR codes.',
        },
      ],
    },
  },
  automation: {
    es: {
      title: 'Desarrollador Python y Automatización | ETL, RPA, n8n e IA local',
      bio: 'Desarrollador Python y especialista en automatización con 2.5 años de experiencia creando pipelines ETL masivos, bots RPA y 9 workflows autónomos en n8n con PostgreSQL, Microsoft Graph API e inferencia local en Ollama sin costos de API.',
      skills: [
        { name: 'Python', category: 'Lenguajes' },
        { name: 'SQL', category: 'Lenguajes' },
        { name: 'TypeScript', category: 'Lenguajes' },
        { name: 'JavaScript', category: 'Lenguajes' },
        { name: 'PowerShell / Bash', category: 'Lenguajes' },
        { name: 'Pandas', category: 'Datos y ETL' },
        { name: 'NumPy', category: 'Datos y ETL' },
        { name: 'Pipelines ETL', category: 'Datos y ETL' },
        { name: 'Excel Automation', category: 'Datos y ETL' },
        { name: 'PyInstaller', category: 'Datos y ETL' },
        { name: 'Power BI', category: 'Datos y ETL' },
        { name: 'n8n', category: 'Automatización e IA' },
        { name: 'Ollama (Qwen 2.5, DeepSeek R1)', category: 'Automatización e IA' },
        { name: 'Microsoft Graph API', category: 'Automatización e IA' },
        { name: 'OAuth 2.0', category: 'Automatización e IA' },
        { name: 'RPA', category: 'Automatización e IA' },
        { name: 'PostgreSQL', category: 'Datos y DevOps' },
        { name: 'MySQL / MariaDB', category: 'Datos y DevOps' },
        { name: 'Redis', category: 'Datos y DevOps' },
        { name: 'Docker Compose', category: 'Datos y DevOps' },
        { name: 'Linux', category: 'Datos y DevOps' },
        { name: 'Cloudflare Tunnel', category: 'Datos y DevOps' },
      ],
      experience: [
        {
          company: 'Fundación Universitaria Horizonte · Bogotá',
          role: 'Desarrollador Python y Especialista en Automatización',
          period: 'Jul 2025 – Mar 2026',
          description: `- Construí pipelines ETL en Python y Pandas (Proyecto Kairós) para procesar 50.000+ marcas biométricas diarias con 99.8% de integridad.
- Automaticé aprovisionamiento de identidades M365/Azure AD con n8n, Python y Graph API (-70% validaciones manuales).
- Orquesté sub-workflows asíncronos en n8n para generación y envío de reportes académicos.`,
        },
        {
          company: 'Freelance · Remoto',
          role: 'Desarrollador Python y Automatización IA',
          period: 'Abr 2024 – Actualidad',
          description: `- Desplegué homeserver IA con Ubuntu, Docker Compose, n8n, PostgreSQL y Ollama CPU (Qwen 2.5, DeepSeek R1) con $0/mes en tokens.
- Desarrollé bots RPA en Python para migrar Excel a MySQL y conciliaciones operativas (-60% tiempo manual).`,
        },
        {
          company: 'Gi Group · Bogotá',
          role: 'Ingeniero de Automatización',
          period: 'Oct 2023 – Mar 2024',
          description: `- Implementé ETL en Python y MySQL alimentando Power BI, reduciendo a la mitad el tiempo de reportes ejecutivos.`,
        },
      ],
      projects: [
        {
          title: 'Kairós',
          tech_stack: 'Python, Pandas, Excel ETL, PyInstaller',
          description:
            'Motor de escritorio .exe que procesa más de 50.000 marcas biométricas diarias y ahorra hasta 12 días manuales al mes.',
        },
        {
          title: 'Homeserver IA y Orquestador n8n',
          tech_stack: 'n8n, Ollama CPU, PostgreSQL, Docker Compose, Cloudflare Tunnel',
          description:
            '9 workflows autónomos (Telegram, radar ATS y verificación M365) operando 24/7 sin APIs de pago.',
        },
      ],
    },
    en: {
      title: 'Python Developer & Automation Specialist | ETL, RPA, n8n & Local AI',
      bio: 'Python Developer & Automation Specialist with 2.5 years of experience building high-volume ETL pipelines, RPA bots, and 9 autonomous n8n workflows backed by PostgreSQL, Microsoft Graph API, and local Ollama CPU inference at zero API cost.',
      skills: [
        { name: 'Python', category: 'Languages' },
        { name: 'SQL', category: 'Languages' },
        { name: 'TypeScript', category: 'Languages' },
        { name: 'PowerShell / Bash', category: 'Languages' },
        { name: 'Pandas / NumPy', category: 'Data & ETL' },
        { name: 'ETL Pipelines', category: 'Data & ETL' },
        { name: 'PyInstaller', category: 'Data & ETL' },
        { name: 'Power BI', category: 'Data & ETL' },
        { name: 'n8n', category: 'Automation & AI' },
        { name: 'Ollama (Qwen 2.5, DeepSeek R1)', category: 'Automation & AI' },
        { name: 'Microsoft Graph API', category: 'Automation & AI' },
        { name: 'OAuth 2.0 / RPA', category: 'Automation & AI' },
        { name: 'PostgreSQL / MySQL / Redis', category: 'Data & DevOps' },
        { name: 'Docker Compose / Linux / Cloudflare Tunnel', category: 'Data & DevOps' },
      ],
      experience: [
        {
          company: 'Fundación Universitaria Horizonte · Bogotá',
          role: 'Python Developer & Automation Specialist',
          period: 'Jul 2025 – Mar 2026',
          description: `- Built Python & Pandas ETL pipelines (Kairós) processing 50,000+ daily biometric records with 99.8% integrity.
- Automated M365/Azure AD identity provisioning with n8n, Python, and Graph API (-70% manual checks).
- Orchestrated asynchronous n8n sub-workflows for academic report delivery.`,
        },
        {
          company: 'Freelance · Remote',
          role: 'Python & AI Automation Developer',
          period: 'Apr 2024 – Present',
          description: `- Deployed a self-hosted AI stack with Ubuntu, Docker Compose, n8n, PostgreSQL, and Ollama CPU ($0/mo token cost).
- Built Python RPA bots for Excel-to-MySQL migration and operational reconciliation (-60% manual time).`,
        },
        {
          company: 'Gi Group · Bogotá',
          role: 'Automation Engineer',
          period: 'Oct 2023 – Mar 2024',
          description: `- Implemented Python & MySQL ETL pipelines feeding Power BI, cutting executive reporting time in half.`,
        },
      ],
      projects: [
        {
          title: 'Kairós',
          tech_stack: 'Python, Pandas, Excel ETL, PyInstaller',
          description:
            'Desktop .exe engine processing 50,000+ daily biometric logs and saving up to 12 manual days per month.',
        },
        {
          title: 'AI Homeserver & n8n Orchestrator',
          tech_stack: 'n8n, Ollama CPU, PostgreSQL, Docker Compose, Cloudflare Tunnel',
          description:
            '9 autonomous workflows (Telegram, ATS job radar, M365 verification) running 24/7 with zero paid LLM APIs.',
        },
      ],
    },
  },
  helpdesk: {
    es: {
      title: 'Soporte TI, Microsoft 365 y CloudOps | Linux, Docker y Redes',
      bio: 'Especialista en Soporte TI (N1/N2), Microsoft 365 y CloudOps con 2.5 años de experiencia administrando identidades en Azure AD, resolviendo incidentes bajo SLA en ServiceNow/Jira y operando infraestructura Ubuntu Server, Docker Compose, Nginx y Cloudflare Zero Trust.',
      skills: [
        { name: 'Soporte TI N1/N2', category: 'Soporte TI e Identidad' },
        { name: 'ServiceNow', category: 'Soporte TI e Identidad' },
        { name: 'Jira Service Desk', category: 'Soporte TI e Identidad' },
        { name: 'Microsoft 365', category: 'Soporte TI e Identidad' },
        { name: 'Azure AD', category: 'Soporte TI e Identidad' },
        { name: 'SLAs / ITIL', category: 'Soporte TI e Identidad' },
        { name: 'Ubuntu Server', category: 'CloudOps y Linux' },
        { name: 'Docker Compose', category: 'CloudOps y Linux' },
        { name: 'Nginx', category: 'CloudOps y Linux' },
        { name: 'Cloudflare Zero Trust', category: 'CloudOps y Linux' },
        { name: 'GitHub Actions', category: 'CloudOps y Linux' },
        { name: 'TCP/IP, DNS, DHCP, VPN', category: 'Redes y Sistemas' },
        { name: 'Windows / Linux', category: 'Redes y Sistemas' },
        { name: 'Hardware / NAS', category: 'Redes y Sistemas' },
        { name: 'PowerShell', category: 'Scripting y Datos' },
        { name: 'Bash', category: 'Scripting y Datos' },
        { name: 'Python / SQL', category: 'Scripting y Datos' },
        { name: 'PostgreSQL / MySQL', category: 'Scripting y Datos' },
      ],
      experience: [
        {
          company: 'Fundación Universitaria Horizonte · Bogotá',
          role: 'Soporte TI, Mesa de Ayuda y Administración M365',
          period: 'Jul 2025 – Mar 2026',
          description: `- Resolví 100+ incidentes mensuales N1/N2 en ServiceNow y Jira Service Desk manteniendo cumplimiento SLA superior al 95%.
- Administré el ciclo de vida, licencias y accesos de 500+ usuarios en Microsoft 365 y Azure Active Directory.
- Diagnostiqué redes cableadas, Wi-Fi, VPN, DNS y DHCP en laboratorios y dependencias académicas.`,
        },
        {
          company: 'Freelance · Remoto',
          role: 'Consultor TI y CloudOps',
          period: 'Abr 2024 – Actualidad',
          description: `- Operé stack Ubuntu Server con Docker Compose, Nginx Alpine, PostgreSQL, Redis y Cloudflare Tunnel sin puertos expuestos.
- Configuré redes LAN/Wi-Fi, routers, switches, NAS y guías técnicas de resolución para usuarios finales.`,
        },
        {
          company: 'Gi Group · Bogotá',
          role: 'Soporte Operativo TI',
          period: 'Oct 2023 – Mar 2024',
          description: `- Audité logs de sincronización, conectividad de bases de datos y copias de seguridad periódicas en red.`,
        },
      ],
      projects: [
        {
          title: 'Homeserver Zero Trust',
          tech_stack: 'Ubuntu Server, Docker Compose, Nginx, PostgreSQL, Cloudflare Tunnel',
          description:
            'Despliegue continuo de portafolio, APIs y n8n con 0 puertos abiertos en el router y 0 fallos systemd.',
        },
        {
          title: 'Mesa de Ayuda TI y Activos',
          tech_stack: 'ServiceNow, Jira Service Desk, Active Directory, Redes',
          description:
            'Centralización del inventario de equipos y mejora de tiempos de respuesta bajo métricas ITIL.',
        },
      ],
    },
    en: {
      title: 'IT Support, Microsoft 365 & CloudOps | Linux, Docker & Networking',
      bio: 'IT Support (L1/L2), Microsoft 365, and CloudOps Specialist with 2.5 years of experience managing Azure AD identities, resolving ServiceNow/Jira tickets under SLA, and operating Ubuntu Server, Docker Compose, Nginx, and Cloudflare Zero Trust stacks.',
      skills: [
        { name: 'IT Support L1/L2', category: 'IT Support & Identity' },
        { name: 'ServiceNow / Jira', category: 'IT Support & Identity' },
        { name: 'Microsoft 365 / Azure AD', category: 'IT Support & Identity' },
        { name: 'SLAs / ITIL', category: 'IT Support & Identity' },
        { name: 'Ubuntu Server / Docker Compose', category: 'CloudOps & Linux' },
        { name: 'Nginx / Cloudflare Zero Trust', category: 'CloudOps & Linux' },
        { name: 'TCP/IP, DNS, DHCP, VPN', category: 'Networking & Systems' },
        { name: 'PowerShell / Bash / Python / SQL', category: 'Scripting & Data' },
      ],
      experience: [
        {
          company: 'Fundación Universitaria Horizonte · Bogotá',
          role: 'IT Support, Helpdesk & M365 Administrator',
          period: 'Jul 2025 – Mar 2026',
          description: `- Resolved 100+ monthly L1/L2 tickets in ServiceNow and Jira Service Desk with 95%+ SLA compliance.
- Managed lifecycle, licenses, and access for 500+ users in Microsoft 365 and Azure Active Directory.
- Troubleshot wired LAN, Wi-Fi, VPN, DNS, and DHCP across university labs and departments.`,
        },
        {
          company: 'Freelance · Remote',
          role: 'IT Consultant & CloudOps',
          period: 'Apr 2024 – Present',
          description: `- Operated Ubuntu Server stack with Docker Compose, Nginx Alpine, PostgreSQL, Redis, and Cloudflare Tunnel with zero open router ports.
- Configured LAN/Wi-Fi, routers, switches, NAS, and end-user troubleshooting guides.`,
        },
        {
          company: 'Gi Group · Bogotá',
          role: 'IT Operations Support',
          period: 'Oct 2023 – Mar 2024',
          description: `- Audited sync logs, database connectivity, and recurring network backups.`,
        },
      ],
      projects: [
        {
          title: 'Zero Trust Homeserver',
          tech_stack: 'Ubuntu Server, Docker Compose, Nginx, PostgreSQL, Cloudflare Tunnel',
          description:
            'Continuous deployment of portfolio, APIs, and n8n with zero open ports and zero systemd failures.',
        },
        {
          title: 'IT Helpdesk & Asset Management',
          tech_stack: 'ServiceNow, Jira Service Desk, Active Directory, Networking',
          description:
            'Centralized hardware inventory and improved incident response times under ITIL practices.',
        },
      ],
    },
  },
};
