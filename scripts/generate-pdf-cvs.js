/**
 * @fileoverview Generador de hojas de vida PDF de 1 sola página 100% compatibles con ATS.
 * Produce enlaces HTTPS clicables reales, sin tablas ni columnas complejas, e incluye
 * verificación automática de conteo de páginas (`count === 1`).
 */
const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');

const PAGE_MARGIN_X = 40;
const PAGE_MARGIN_TOP = 32;
const PAGE_MARGIN_BOTTOM = 28;
const PAGE_WIDTH = 612;
const CONTENT_WIDTH = PAGE_WIDTH - PAGE_MARGIN_X * 2;

/**
 * Construye un buffer PDF tamaño Carta de una sola página optimizado para parsers ATS.
 * @param {object} cvData - Datos estructurados de perfil, experiencia, skills, educación y proyectos.
 * @returns {Promise<{ buffer: Buffer, pageCount: number }>}
 */
function buildPdfBuffer(cvData) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'LETTER',
      margins: {
        top: PAGE_MARGIN_TOP,
        bottom: PAGE_MARGIN_BOTTOM,
        left: PAGE_MARGIN_X,
        right: PAGE_MARGIN_X,
      },
      bufferPages: true,
      info: {
        Title: `${cvData.profile.full_name} - ${cvData.profile.title}`,
        Author: cvData.profile.full_name,
        Subject: 'Hoja de vida ATS',
      },
    });

    const buffers = [];
    let pageCount = 0;
    doc.on('data', (chunk) => buffers.push(chunk));
    doc.on('end', () => {
      resolve({ buffer: Buffer.concat(buffers), pageCount });
    });
    doc.on('error', reject);

    const profile = cvData.profile;

    // Cabecera centrada en el cuerpo (no en header/footer PDF para no romper parsers ATS)
    doc
      .font('Helvetica-Bold')
      .fontSize(19)
      .fillColor('#111111')
      .text(profile.full_name.toUpperCase(), PAGE_MARGIN_X, PAGE_MARGIN_TOP, {
        width: CONTENT_WIDTH,
        align: 'center',
      });
    doc.moveDown(0.12);

    doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .fillColor('#222222')
      .text(profile.title, PAGE_MARGIN_X, doc.y, {
        width: CONTENT_WIDTH,
        align: 'center',
      });
    doc.moveDown(0.2);

    // Línea de contacto con enlaces HTTPS clicables
    const line1 = `${profile.location} | Remoto LATAM/US | ${profile.email} | ${profile.whatsapp}`;
    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor('#333333')
      .text(line1, PAGE_MARGIN_X, doc.y, {
        width: CONTENT_WIDTH,
        align: 'center',
      });
    doc.moveDown(0.1);

    const linkItems = [
      { label: 'portafolio.markivo.site', url: 'https://portafolio.markivo.site' },
      { label: 'linkedin.com/in/jeison-molina12', url: 'https://www.linkedin.com/in/jeison-molina12/' },
      { label: 'github.com/jeisonMolina21', url: 'https://github.com/jeisonMolina21' },
    ];
    doc.font('Helvetica').fontSize(8.5);
    const sep = '  |  ';
    const totalW =
      linkItems.reduce((sum, item) => sum + doc.widthOfString(item.label), 0) +
      doc.widthOfString(sep) * (linkItems.length - 1);
    let cursorX = PAGE_MARGIN_X + (CONTENT_WIDTH - totalW) / 2;
    const linksY = doc.y;

    linkItems.forEach((item, idx) => {
      const w = doc.widthOfString(item.label);
      doc.fillColor('#0b5fd6').text(item.label, cursorX, linksY, {
        underline: false,
        lineBreak: false,
      });
      doc.link(cursorX, linksY, w, 11, item.url);
      cursorX += w;
      if (idx < linkItems.length - 1) {
        const sw = doc.widthOfString(sep);
        doc.fillColor('#555555').text(sep, cursorX, linksY, { lineBreak: false });
        cursorX += sw;
      }
    });
    doc.y = linksY + 14;
    doc.x = PAGE_MARGIN_X;

    // Utilidad de encabezado estándar ATS con regla sutil
    const drawSectionHeader = (label) => {
      doc.moveDown(0.35);
      const y = doc.y;
      doc
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .fillColor('#111111')
        .text(label.toUpperCase(), PAGE_MARGIN_X, y, {
          width: CONTENT_WIDTH,
          characterSpacing: 0.4,
        });
      const ruleY = doc.y + 1.5;
      doc
        .moveTo(PAGE_MARGIN_X, ruleY)
        .lineTo(PAGE_WIDTH - PAGE_MARGIN_X, ruleY)
        .strokeColor('#222222')
        .lineWidth(0.75)
        .stroke();
      doc.y = ruleY + 5;
    };

    // Resumen profesional
    drawSectionHeader('Resumen profesional');
    doc
      .font('Helvetica')
      .fontSize(8.8)
      .fillColor('#222222')
      .text(profile.bio, PAGE_MARGIN_X, doc.y, {
        width: CONTENT_WIDTH,
        lineGap: 1.2,
      });

    // Experiencia profesional
    drawSectionHeader('Experiencia profesional');
    cvData.experience.forEach((exp, expIdx) => {
      const yStart = doc.y;
      doc
        .font('Helvetica-Bold')
        .fontSize(9.2)
        .fillColor('#111111')
        .text(exp.role, PAGE_MARGIN_X, yStart, { width: CONTENT_WIDTH - 120, lineBreak: false });
      doc
        .font('Helvetica')
        .fontSize(8.5)
        .fillColor('#444444')
        .text(exp.period, PAGE_MARGIN_X, yStart, { width: CONTENT_WIDTH, align: 'right' });

      doc
        .font('Helvetica-Oblique')
        .fontSize(8.6)
        .fillColor('#333333')
        .text(exp.company, PAGE_MARGIN_X, doc.y + 0.5, { width: CONTENT_WIDTH });
      doc.moveDown(0.15);

      const bullets = exp.description
        .split('\n')
        .map((line) => line.replace(/^-+\s*/, '').trim())
        .filter(Boolean);

      bullets.forEach((bullet) => {
        const bulletY = doc.y;
        doc.font('Helvetica').fontSize(8.6).fillColor('#222222');
        doc.text('•', PAGE_MARGIN_X + 4, bulletY, { lineBreak: false });
        doc.text(bullet, PAGE_MARGIN_X + 14, bulletY, {
          width: CONTENT_WIDTH - 14,
          lineGap: 1,
        });
        doc.moveDown(0.12);
      });

      if (expIdx < cvData.experience.length - 1) doc.moveDown(0.32);
    });

    // Habilidades técnicas
    drawSectionHeader('Habilidades técnicas');
    const categories = {};
    cvData.skills.forEach((skill) => {
      if (!categories[skill.category]) categories[skill.category] = [];
      categories[skill.category].push(skill.name);
    });
    Object.entries(categories).forEach(([cat, items]) => {
      doc
        .font('Helvetica-Bold')
        .fontSize(8.6)
        .fillColor('#111111')
        .text(`${cat}: `, PAGE_MARGIN_X, doc.y, { continued: true, width: CONTENT_WIDTH });
      doc
        .font('Helvetica')
        .fontSize(8.6)
        .fillColor('#222222')
        .text(items.join(', '), { lineGap: 1 });
      doc.moveDown(0.18);
    });

    // Educación
    drawSectionHeader('Educación');
    cvData.education.forEach((edu, idx) => {
      const yStart = doc.y;
      doc
        .font('Helvetica-Bold')
        .fontSize(9)
        .fillColor('#111111')
        .text(edu.degree, PAGE_MARGIN_X, yStart, { width: CONTENT_WIDTH - 100, lineBreak: false });
      doc
        .font('Helvetica')
        .fontSize(8.5)
        .fillColor('#444444')
        .text(edu.period, PAGE_MARGIN_X, yStart, { width: CONTENT_WIDTH, align: 'right' });
      doc
        .font('Helvetica')
        .fontSize(8.6)
        .fillColor('#333333')
        .text(edu.institution, PAGE_MARGIN_X, doc.y + 0.5, { width: CONTENT_WIDTH });
      if (idx < cvData.education.length - 1) doc.moveDown(0.28);
    });

    // Proyectos destacados
    drawSectionHeader('Proyectos destacados');
    cvData.projects.forEach((proj, idx) => {
      doc
        .font('Helvetica-Bold')
        .fontSize(9)
        .fillColor('#111111')
        .text(`${proj.title} — `, PAGE_MARGIN_X, doc.y, { continued: true, width: CONTENT_WIDTH });
      doc
        .font('Helvetica-Oblique')
        .fontSize(8.5)
        .fillColor('#444444')
        .text(proj.tech_stack);
      doc
        .font('Helvetica')
        .fontSize(8.6)
        .fillColor('#222222')
        .text(proj.description, PAGE_MARGIN_X, doc.y + 0.5, {
          width: CONTENT_WIDTH,
          lineGap: 1,
        });
      if (idx < cvData.projects.length - 1) doc.moveDown(0.28);
    });

    pageCount = doc.bufferedPageRange().count;
    doc.end();
  });
}

const staticRoleCvData = {
  fullstack: {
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
      { name: 'HTML5', category: 'Frontend' },
      { name: 'CSS3', category: 'Frontend' },
      { name: 'Node.js', category: 'Backend' },
      { name: 'Fastify 5', category: 'Backend' },
      { name: 'Express', category: 'Backend' },
      { name: 'REST APIs', category: 'Backend' },
      { name: 'Zod', category: 'Backend' },
      { name: 'Prisma', category: 'Backend' },
      { name: 'Sequelize', category: 'Backend' },
      { name: 'JWT', category: 'Backend' },
      { name: 'OAuth 2.0', category: 'Backend' },
      { name: 'PostgreSQL', category: 'Datos y DevOps' },
      { name: 'MySQL/MariaDB', category: 'Datos y DevOps' },
      { name: 'SQLite', category: 'Datos y DevOps' },
      { name: 'SQL Server', category: 'Datos y DevOps' },
      { name: 'Docker', category: 'Datos y DevOps' },
      { name: 'Nginx', category: 'Datos y DevOps' },
      { name: 'Git', category: 'Datos y DevOps' },
      { name: 'Linux', category: 'Datos y DevOps' },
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
  automation: {
    title: 'Desarrollador Python y Automatización | ETL, RPA, n8n e IA local',
    bio: 'Desarrollador Python y especialista en automatización con 2.5 años de experiencia creando pipelines ETL masivos, bots RPA y 9 workflows autónomos en n8n con PostgreSQL, Microsoft Graph API e inferencia local en Ollama sin costos de API.',
    skills: [
      { name: 'Python', category: 'Lenguajes' },
      { name: 'SQL', category: 'Lenguajes' },
      { name: 'TypeScript', category: 'Lenguajes' },
      { name: 'JavaScript', category: 'Lenguajes' },
      { name: 'PowerShell', category: 'Lenguajes' },
      { name: 'Bash', category: 'Lenguajes' },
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
      { name: 'MySQL/MariaDB', category: 'Datos y DevOps' },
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
  helpdesk: {
    title: 'Soporte TI, Microsoft 365 y CloudOps | Linux, Docker y Redes',
    bio: 'Especialista en Soporte TI (N1/N2), Microsoft 365 y CloudOps con 2.5 años de experiencia administrando identidades en Azure AD, resolviendo incidentes bajo SLA en ServiceNow/Jira y operando infraestructura Ubuntu Server, Docker Compose, Nginx y Cloudflare Zero Trust.',
    skills: [
      { name: 'N1/N2', category: 'Soporte TI e Identidad' },
      { name: 'ServiceNow', category: 'Soporte TI e Identidad' },
      { name: 'Jira Service Desk', category: 'Soporte TI e Identidad' },
      { name: 'Microsoft 365', category: 'Soporte TI e Identidad' },
      { name: 'Azure AD', category: 'Soporte TI e Identidad' },
      { name: 'SLAs', category: 'Soporte TI e Identidad' },
      { name: 'ITIL', category: 'Soporte TI e Identidad' },
      { name: 'Ubuntu Server', category: 'CloudOps y Linux' },
      { name: 'Docker Compose', category: 'CloudOps y Linux' },
      { name: 'Nginx', category: 'CloudOps y Linux' },
      { name: 'Cloudflare Zero Trust', category: 'CloudOps y Linux' },
      { name: 'GitHub Actions', category: 'CloudOps y Linux' },
      { name: 'TCP/IP', category: 'Redes y Sistemas' },
      { name: 'DNS', category: 'Redes y Sistemas' },
      { name: 'DHCP', category: 'Redes y Sistemas' },
      { name: 'VPN', category: 'Redes y Sistemas' },
      { name: 'Windows/Linux', category: 'Redes y Sistemas' },
      { name: 'Hardware', category: 'Redes y Sistemas' },
      { name: 'NAS', category: 'Redes y Sistemas' },
      { name: 'PowerShell', category: 'Scripting y Datos' },
      { name: 'Bash', category: 'Scripting y Datos' },
      { name: 'Python', category: 'Scripting y Datos' },
      { name: 'SQL', category: 'Scripting y Datos' },
      { name: 'PostgreSQL', category: 'Scripting y Datos' },
      { name: 'MySQL', category: 'Scripting y Datos' },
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
};

const commonEducation = [
  {
    institution: 'Corporación Unificada Nacional (CUN)',
    degree: 'Ingeniería de Sistemas (7mo semestre)',
    period: '2023 – 2027',
  },
  {
    institution: 'Servicio Nacional de Aprendizaje (SENA)',
    degree: 'Tecnólogo en Análisis y Desarrollo de Software',
    period: '2025 – 2027',
  },
];

const baselineProfile = {
  full_name: 'Jeison Molina',
  location: 'Bogotá, Colombia',
  email: 'andreyyeisonmg@gmail.com',
  whatsapp: '+57 350 549 8014',
};

const publicDir = path.join(__dirname, '../../frontend/public');

async function main() {
  const roles = ['fullstack', 'automation', 'helpdesk'];
  let failed = false;

  for (const role of roles) {
    const roleData = staticRoleCvData[role];
    const cvData = {
      profile: {
        ...baselineProfile,
        title: roleData.title,
        bio: roleData.bio,
      },
      experience: roleData.experience,
      skills: roleData.skills,
      projects: roleData.projects,
      education: commonEducation,
    };

    const { buffer, pageCount } = await buildPdfBuffer(cvData);
    if (pageCount !== 1) {
      console.error(`FAIL: cv-${role}.pdf overflowed to ${pageCount} pages`);
      failed = true;
    }

    const filename = `cv-${role}.pdf`;
    fs.writeFileSync(path.join(publicDir, filename), buffer);
    console.log(`Generated ${filename} (${pageCount} page, ${buffer.length} bytes)`);

    if (role === 'fullstack') {
      fs.writeFileSync(path.join(publicDir, 'cv.pdf'), buffer);
      console.log(`Generated cv.pdf (${pageCount} page, ${buffer.length} bytes)`);
    }
  }

  if (failed) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
