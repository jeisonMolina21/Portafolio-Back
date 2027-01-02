/**
 * @fileoverview Generador PDF ATS de 1 página optimizado para reclutadores y parsers.
 * Layout de columna única sin tablas ni imágenes, encabezados estándar,
 * tipografía legible (Helvetica 9–9.5pt) y enlaces HTTPS clicables reales.
 */
import PDFDocument from 'pdfkit';

const MARGIN_X = 40;
const MARGIN_TOP = 34;
const MARGIN_BOTTOM = 30;
const PAGE_WIDTH = 612;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;

export function buildAtsPdf(cvData: any): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'LETTER',
      margins: { top: MARGIN_TOP, bottom: MARGIN_BOTTOM, left: MARGIN_X, right: MARGIN_X },
      bufferPages: true,
      info: {
        Title: `${cvData.profile?.full_name || 'Jeison Molina'} - ${cvData.profile?.title || 'CV'}`,
        Author: cvData.profile?.full_name || 'Jeison Molina',
        Subject: 'Hoja de vida ATS',
      },
    });

    const buffers: Buffer[] = [];
    doc.on('data', (chunk) => buffers.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(buffers)));
    doc.on('error', reject);

    const lang = cvData.lang === 'en' ? 'en' : 'es';
    const compact = Boolean(cvData.compact);
    const bodySize = compact ? 8.15 : 9;
    const bulletSize = compact ? 7.95 : 8.9;
    const headerGap = compact ? 0.24 : 0.42;
    const itemGap = compact ? 0.16 : 0.34;
    const profile = cvData.profile || {};
    const fullName = String(profile.full_name || 'Jeison Molina');
    const title = String(profile.title || '');
    const email = String(profile.email || 'andreyyeisonmg@gmail.com');
    const phone = String(profile.whatsapp || '+57 350 549 8014');
    const location = String(profile.location || 'Bogotá, Colombia');
    const portfolioUrl = String(profile.portfolio_url || 'https://portafolio.markivo.site');
    const linkedinUrl = String(profile.linkedin || 'https://www.linkedin.com/in/jeison-molina12/');
    const githubUrl = String(profile.github || 'https://github.com/jeisonMolina21');

    // Cabecera centrada en el cuerpo del documento (compatible con parsers ATS)
    doc
      .font('Helvetica-Bold')
      .fontSize(20)
      .fillColor('#111111')
      .text(fullName.toUpperCase(), MARGIN_X, MARGIN_TOP, { width: CONTENT_WIDTH, align: 'center' });
    doc.moveDown(0.14);

    if (title) {
      doc
        .font('Helvetica-Bold')
        .fontSize(10.5)
        .fillColor('#222222')
        .text(title, MARGIN_X, doc.y, { width: CONTENT_WIDTH, align: 'center' });
      doc.moveDown(0.2);
    }

    const contactLine = `${location} | ${lang === 'en' ? 'Remote LATAM/US' : 'Remoto LATAM/US'} | ${email} | ${phone}`;
    doc
      .font('Helvetica')
      .fontSize(8.8)
      .fillColor('#333333')
      .text(contactLine, MARGIN_X, doc.y, { width: CONTENT_WIDTH, align: 'center' });
    doc.moveDown(0.12);

    const normalizeHttps = (url: string) =>
      url.startsWith('http://') || url.startsWith('https://') ? url : `https://${url}`;
    const linkItems = [
      { label: 'portafolio.markivo.site', url: normalizeHttps(portfolioUrl) },
      { label: 'linkedin.com/in/jeison-molina12', url: normalizeHttps(linkedinUrl) },
      { label: 'github.com/jeisonMolina21', url: normalizeHttps(githubUrl) },
    ];

    doc.font('Helvetica').fontSize(8.8);
    const sep = '  |  ';
    const totalW =
      linkItems.reduce((sum, item) => sum + doc.widthOfString(item.label), 0) +
      doc.widthOfString(sep) * (linkItems.length - 1);
    let cursorX = MARGIN_X + (CONTENT_WIDTH - totalW) / 2;
    const linksY = doc.y;

    linkItems.forEach((item, idx) => {
      const w = doc.widthOfString(item.label);
      doc.fillColor('#0b5fd6').text(item.label, cursorX, linksY, { lineBreak: false });
      doc.link(cursorX, linksY, w, 11, item.url);
      cursorX += w;
      if (idx < linkItems.length - 1) {
        const sw = doc.widthOfString(sep);
        doc.fillColor('#666666').text(sep, cursorX, linksY, { lineBreak: false });
        cursorX += sw;
      }
    });
    doc.y = linksY + 15;
    doc.x = MARGIN_X;

    const drawSectionHeader = (label: string) => {
      doc.moveDown(headerGap);
      doc
        .font('Helvetica-Bold')
        .fontSize(compact ? 9 : 9.8)
        .fillColor('#111111')
        .text(label.toUpperCase(), MARGIN_X, doc.y, { width: CONTENT_WIDTH, characterSpacing: 0.4 });
      const ruleY = doc.y + 1.2;
      doc
        .moveTo(MARGIN_X, ruleY)
        .lineTo(PAGE_WIDTH - MARGIN_X, ruleY)
        .strokeColor('#222222')
        .lineWidth(0.75)
        .stroke();
      doc.y = ruleY + (compact ? 3.5 : 5);
    };

    const bio = String(profile.bio || profile.bio_es || '').trim();
    if (bio) {
      drawSectionHeader(lang === 'en' ? 'Professional Summary' : 'Resumen profesional');
      doc
        .font('Helvetica')
        .fontSize(bodySize)
        .fillColor('#222222')
        .text(bio, MARGIN_X, doc.y, { width: CONTENT_WIDTH, lineGap: compact ? 0.9 : 1.4 });
    }

    const experiences = Array.isArray(cvData.experience) ? cvData.experience : [];
    if (experiences.length > 0) {
      drawSectionHeader(lang === 'en' ? 'Professional Experience' : 'Experiencia profesional');
      experiences.forEach((exp: any, expIdx: number) => {
        const yStart = doc.y;
        const roleLabel = String(exp.role || exp.title || '');
        const companyLabel = String(exp.company || exp.organization || '');
        const periodLabel = String(exp.period || exp.period_label || '');

        doc
          .font('Helvetica-Bold')
          .fontSize(compact ? 8.6 : 9.5)
          .fillColor('#111111')
          .text(roleLabel, MARGIN_X, yStart, { width: CONTENT_WIDTH - 125, lineBreak: false });
        doc
          .font('Helvetica')
          .fontSize(compact ? 8 : 8.8)
          .fillColor('#444444')
          .text(periodLabel, MARGIN_X, yStart, { width: CONTENT_WIDTH, align: 'right' });

        if (companyLabel) {
          doc
            .font('Helvetica-Oblique')
            .fontSize(compact ? 8 : 8.9)
            .fillColor('#333333')
            .text(companyLabel, MARGIN_X, doc.y + 0.5, { width: CONTENT_WIDTH });
        }
        doc.moveDown(compact ? 0.08 : 0.18);

        const bullets: string[] = Array.isArray(exp.highlights)
          ? exp.highlights
          : String(exp.description || '')
              .split('\n')
              .map((l) => l.replace(/^-+\s*/, '').trim())
              .filter(Boolean);

        bullets.forEach((bullet) => {
          const bulletY = doc.y;
          doc.font('Helvetica').fontSize(bulletSize).fillColor('#222222');
          doc.text('•', MARGIN_X + 4, bulletY, { lineBreak: false });
          doc.text(bullet, MARGIN_X + 14, bulletY, {
            width: CONTENT_WIDTH - 14,
            lineGap: compact ? 0.8 : 1.25,
          });
          doc.moveDown(compact ? 0.06 : 0.14);
        });
        if (expIdx < experiences.length - 1) doc.moveDown(itemGap);
      });
    }

    const skills = Array.isArray(cvData.skills) ? cvData.skills : [];
    if (skills.length > 0) {
      drawSectionHeader(lang === 'en' ? 'Technical Skills' : 'Habilidades técnicas');
      if (skills[0]?.group && skills[0]?.items) {
        skills.forEach((g: any) => {
          doc
            .font('Helvetica-Bold')
            .fontSize(compact ? 8.1 : 9)
            .fillColor('#111111')
            .text(`${g.group}: `, MARGIN_X, doc.y, { continued: true, width: CONTENT_WIDTH });
          doc
            .font('Helvetica')
            .fontSize(compact ? 8.1 : 9)
            .fillColor('#222222')
            .text(String(g.items), { lineGap: compact ? 0.7 : 1.2 });
          doc.moveDown(compact ? 0.1 : 0.22);
        });
      } else {
        const grouped: Record<string, string[]> = {};
        skills.forEach((s: any) => {
          const cat = s.category || 'General';
          if (!grouped[cat]) grouped[cat] = [];
          grouped[cat].push(s.name || s.skill || String(s));
        });
        Object.entries(grouped).forEach(([cat, items]) => {
          doc
            .font('Helvetica-Bold')
            .fontSize(compact ? 8.1 : 9)
            .fillColor('#111111')
            .text(`${cat}: `, MARGIN_X, doc.y, { continued: true, width: CONTENT_WIDTH });
          doc
            .font('Helvetica')
            .fontSize(compact ? 8.1 : 9)
            .fillColor('#222222')
            .text(items.join(', '), { lineGap: compact ? 0.7 : 1.2 });
          doc.moveDown(compact ? 0.1 : 0.22);
        });
      }
    }

    const education = Array.isArray(cvData.education) ? cvData.education : [];
    if (education.length > 0) {
      drawSectionHeader(lang === 'en' ? 'Education' : 'Educación');
      education.forEach((edu: any, idx: number) => {
        const yStart = doc.y;
        const degree = typeof edu === 'string' ? edu : String(edu.degree || edu.title || '');
        const inst = typeof edu === 'string' ? '' : String(edu.institution || edu.organization || '');
        const period = typeof edu === 'string' ? '' : String(edu.period || edu.period_label || '');

        doc
          .font('Helvetica-Bold')
          .fontSize(compact ? 8.4 : 9.2)
          .fillColor('#111111')
          .text(degree, MARGIN_X, yStart, { width: CONTENT_WIDTH - 105, lineBreak: false });
        if (period) {
          doc
            .font('Helvetica')
            .fontSize(compact ? 8 : 8.8)
            .fillColor('#444444')
            .text(period, MARGIN_X, yStart, { width: CONTENT_WIDTH, align: 'right' });
        }
        if (inst) {
          doc
            .font('Helvetica')
            .fontSize(compact ? 8 : 8.8)
            .fillColor('#333333')
            .text(inst, MARGIN_X, doc.y + 0.5, { width: CONTENT_WIDTH });
        }
        if (idx < education.length - 1) doc.moveDown(compact ? 0.16 : 0.32);
      });
    }

    const projects = Array.isArray(cvData.projects) ? cvData.projects : [];
    if (projects.length > 0) {
      drawSectionHeader(lang === 'en' ? 'Key Projects' : 'Proyectos destacados');
      projects.forEach((proj: any, idx: number) => {
        const name = String(proj.name || proj.title || '');
        const stack = String(proj.stack || proj.tech_stack || '');
        const desc = String(proj.desc || proj.description || '');
        doc
          .font('Helvetica-Bold')
          .fontSize(compact ? 8.3 : 9.2)
          .fillColor('#111111')
          .text(stack ? `${name} — ` : name, MARGIN_X, doc.y, {
            continued: Boolean(stack),
            width: CONTENT_WIDTH,
          });
        if (stack) {
          doc.font('Helvetica-Oblique').fontSize(compact ? 7.9 : 8.8).fillColor('#444444').text(stack);
        }
        if (desc) {
          doc
            .font('Helvetica')
            .fontSize(compact ? 8 : 8.9)
            .fillColor('#222222')
            .text(desc, MARGIN_X, doc.y + 0.5, {
              width: CONTENT_WIDTH,
              lineGap: compact ? 0.7 : 1.2,
            });
        }
        if (idx < projects.length - 1) doc.moveDown(compact ? 0.16 : 0.32);
      });
    }

    const languages = Array.isArray(cvData.languages) ? cvData.languages : [];
    if (languages.length > 0) {
      drawSectionHeader(lang === 'en' ? 'Languages' : 'Idiomas');
      doc
        .font('Helvetica')
        .fontSize(compact ? 8.2 : 9)
        .fillColor('#222222')
        .text(
          languages
            .map((l: any) =>
              typeof l === 'string' ? l : `${l.name || l.title}: ${l.level || l.period_label || ''}`
            )
            .join('  ·  '),
          MARGIN_X,
          doc.y,
          { width: CONTENT_WIDTH }
        );
    }

    const certifications = Array.isArray(cvData.certifications) ? cvData.certifications : [];
    if (certifications.length > 0) {
      drawSectionHeader(lang === 'en' ? 'Certifications' : 'Certificaciones');
      certifications.forEach((c: any) => {
        const text =
          typeof c === 'string'
            ? c
            : [c.title, c.organization, c.period_label].filter(Boolean).join(' · ');
        doc
          .font('Helvetica')
          .fontSize(8.9)
          .fillColor('#222222')
          .text(`• ${text}`, MARGIN_X + 4, doc.y, { width: CONTENT_WIDTH - 4 });
        doc.moveDown(0.14);
      });
    }

    doc.end();
  });
}
