/**
 * @fileoverview Generador PDF ATS moderno de 1 página (columna única, sin tablas ni imágenes).
 * Diseño editorial minimalista con márgenes amplios, jerarquía tipográfica clara,
 * acento sobrio azul pizarra (#1E3A5F) y enlaces HTTPS clicables.
 */
import PDFDocument from 'pdfkit';

const MARGIN_X = 46;
const MARGIN_TOP = 38;
const MARGIN_BOTTOM = 34;
const PAGE_WIDTH = 612;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;

const COLOR_DARK = '#0F172A';
const COLOR_BODY = '#334155';
const COLOR_MUTED = '#64748B';
const COLOR_ACCENT = '#1E3A5F';
const COLOR_LINK = '#1D4ED8';
const COLOR_RULE = '#CBD5E1';

function splitEducationString(raw: string): { degree: string; inst: string; period: string } {
  const trimmed = raw.trim();
  const periodMatch = trimmed.match(/\(([^()]+)\)\s*$/);
  const period = periodMatch ? periodMatch[1].trim() : '';
  const withoutPeriod = periodMatch ? trimmed.slice(0, periodMatch.index).trim() : trimmed;
  const parts = withoutPeriod.split(/\s*·\s*/);
  if (parts.length >= 2) {
    return {
      degree: parts[0].trim(),
      inst: parts.slice(1).join(' · ').trim(),
      period,
    };
  }
  return { degree: withoutPeriod, inst: '', period };
}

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
    const bodySize = compact ? 8.8 : 9.4;
    const bulletSize = compact ? 8.6 : 9.2;
    const lineGap = compact ? 1.5 : 2.1;
    const sectionGap = compact ? 0.36 : 0.78;
    const itemGap = compact ? 0.28 : 0.48;

    const profile = cvData.profile || {};
    const fullName = String(profile.full_name || 'Jeison Molina');
    const title = String(profile.title || '');
    const email = String(profile.email || 'andreyyeisonmg@gmail.com');
    const phone = String(profile.whatsapp || '+57 350 549 8014');
    const location = String(profile.location || 'Bogotá, Colombia');
    const portfolioUrl = String(profile.portfolio_url || 'https://portafolio.markivo.site');
    const linkedinUrl = String(profile.linkedin || 'https://www.linkedin.com/in/jeison-molina12/');
    const githubUrl = String(profile.github || 'https://github.com/jeisonMolina21');

    // Cabecera limpia alineada a la izquierda (máxima legibilidad ATS y humana)
    doc
      .font('Helvetica-Bold')
      .fontSize(22)
      .fillColor(COLOR_DARK)
      .text(fullName, MARGIN_X, MARGIN_TOP, { width: CONTENT_WIDTH });

    if (title) {
      doc
        .font('Helvetica')
        .fontSize(11)
        .fillColor(COLOR_ACCENT)
        .text(title, MARGIN_X, doc.y + 1, { width: CONTENT_WIDTH });
    }

    doc.moveDown(0.28);
    const contactLine = `${location} (${lang === 'en' ? 'Remote' : 'Remoto'})  ·  ${email}  ·  ${phone}`;
    doc
      .font('Helvetica')
      .fontSize(8.8)
      .fillColor(COLOR_MUTED)
      .text(contactLine, MARGIN_X, doc.y, { width: CONTENT_WIDTH });

    const normalizeHttps = (url: string) =>
      url.startsWith('http://') || url.startsWith('https://') ? url : `https://${url}`;
    const linkItems = [
      { label: 'portafolio.markivo.site', url: normalizeHttps(portfolioUrl) },
      { label: 'linkedin.com/in/jeison-molina12', url: normalizeHttps(linkedinUrl) },
      { label: 'github.com/jeisonMolina21', url: normalizeHttps(githubUrl) },
    ];

    let cursorX = MARGIN_X;
    const linksY = doc.y + 2;
    doc.font('Helvetica').fontSize(8.6);
    const sep = '  ·  ';
    linkItems.forEach((item, idx) => {
      const w = doc.widthOfString(item.label);
      doc.fillColor(COLOR_LINK).text(item.label, cursorX, linksY, { lineBreak: false });
      doc.link(cursorX, linksY, w, 11, item.url);
      cursorX += w;
      if (idx < linkItems.length - 1) {
        const sw = doc.widthOfString(sep);
        doc.fillColor(COLOR_MUTED).text(sep, cursorX, linksY, { lineBreak: false });
        cursorX += sw;
      }
    });

    const headerRuleY = linksY + 15;
    doc
      .moveTo(MARGIN_X, headerRuleY)
      .lineTo(PAGE_WIDTH - MARGIN_X, headerRuleY)
      .strokeColor(COLOR_ACCENT)
      .lineWidth(1.4)
      .stroke();
    doc.y = headerRuleY + 4;
    doc.x = MARGIN_X;

    const ensureSpace = (needed: number) => {
      if (doc.y + needed > 792 - MARGIN_BOTTOM) {
        doc.addPage();
        doc.y = MARGIN_TOP;
        doc.x = MARGIN_X;
      }
    };

    const drawSectionHeader = (label: string, minSpace = 58) => {
      ensureSpace(minSpace);
      doc.moveDown(sectionGap);
      doc
        .font('Helvetica-Bold')
        .fontSize(8.6)
        .fillColor(COLOR_ACCENT)
        .text(label.toUpperCase(), MARGIN_X, doc.y, {
          width: CONTENT_WIDTH,
          characterSpacing: 0.9,
        });
      const ruleY = doc.y + 2;
      doc
        .moveTo(MARGIN_X, ruleY)
        .lineTo(PAGE_WIDTH - MARGIN_X, ruleY)
        .strokeColor(COLOR_RULE)
        .lineWidth(0.65)
        .stroke();
      doc.y = ruleY + (compact ? 6 : 7.5);
    };

    const bio = String(profile.bio || profile.bio_es || '').trim();
    if (bio) {
      drawSectionHeader(lang === 'en' ? 'Profile' : 'Perfil profesional');
      doc
        .font('Helvetica')
        .fontSize(bodySize)
        .fillColor(COLOR_BODY)
        .text(bio, MARGIN_X, doc.y, { width: CONTENT_WIDTH, lineGap });
    }

    const experiences = Array.isArray(cvData.experience) ? cvData.experience : [];
    if (experiences.length > 0) {
      drawSectionHeader(lang === 'en' ? 'Experience' : 'Experiencia laboral');
      experiences.forEach((exp: any, expIdx: number) => {
        ensureSpace(72);
        const yStart = doc.y;
        const roleLabel = String(exp.role || exp.title || '');
        const companyLabel = String(exp.company || exp.organization || '');
        const periodLabel = String(exp.period || exp.period_label || '');

        doc
          .font('Helvetica-Bold')
          .fontSize(compact ? 9.4 : 10)
          .fillColor(COLOR_DARK)
          .text(roleLabel, MARGIN_X, yStart, { width: CONTENT_WIDTH - 120, lineBreak: false });
        doc
          .font('Helvetica')
          .fontSize(8.6)
          .fillColor(COLOR_MUTED)
          .text(periodLabel, MARGIN_X, yStart + 1, { width: CONTENT_WIDTH, align: 'right' });

        if (companyLabel) {
          doc
            .font('Helvetica')
            .fontSize(compact ? 8.5 : 8.9)
            .fillColor(COLOR_ACCENT)
            .text(companyLabel, MARGIN_X, doc.y + 1, { width: CONTENT_WIDTH });
        }
        doc.moveDown(compact ? 0.16 : 0.24);

        const bullets: string[] = Array.isArray(exp.highlights)
          ? exp.highlights
          : String(exp.description || '')
              .split('\n')
              .map((l) => l.replace(/^-+\s*/, '').trim())
              .filter(Boolean);

        bullets.forEach((bullet) => {
          const bulletY = doc.y;
          doc.font('Helvetica').fontSize(bulletSize).fillColor(COLOR_ACCENT);
          doc.text('•', MARGIN_X + 3, bulletY, { lineBreak: false });
          doc.fillColor(COLOR_BODY).text(bullet, MARGIN_X + 14, bulletY, {
            width: CONTENT_WIDTH - 14,
            lineGap: compact ? 1.25 : 1.7,
          });
          doc.moveDown(compact ? 0.12 : 0.2);
        });
        if (expIdx < experiences.length - 1) doc.moveDown(itemGap);
      });
    }

    const projects = Array.isArray(cvData.projects) ? cvData.projects : [];
    if (projects.length > 0) {
      drawSectionHeader(lang === 'en' ? 'Selected Projects' : 'Proyectos destacados');
      projects.forEach((proj: any, idx: number) => {
        ensureSpace(44);
        const name = String(proj.name || proj.title || '');
        const stack = String(proj.stack || proj.tech_stack || '');
        const desc = String(proj.desc || proj.description || '');
        doc
          .font('Helvetica-Bold')
          .fontSize(compact ? 9 : 9.4)
          .fillColor(proj.url ? COLOR_LINK : COLOR_DARK);
        const nameLabel = stack ? `${name}  ·  ` : name;
        const projTitleY = doc.y;
        const nameW = doc.widthOfString(name);
        doc.text(nameLabel, MARGIN_X, projTitleY, {
          continued: Boolean(stack),
          width: CONTENT_WIDTH,
        });
        if (proj.url) {
          const safeUrl = String(proj.url).startsWith('http')
            ? String(proj.url)
            : `https://${proj.url}`;
          doc.link(MARGIN_X, projTitleY, nameW, 11, safeUrl);
        }
        if (stack) {
          doc
            .font('Helvetica')
            .fontSize(compact ? 8.3 : 8.7)
            .fillColor(COLOR_MUTED)
            .text(stack);
        }
        if (desc) {
          doc
            .font('Helvetica')
            .fontSize(compact ? 8.6 : 9.1)
            .fillColor(COLOR_BODY)
            .text(desc, MARGIN_X, doc.y + 1, { width: CONTENT_WIDTH, lineGap: compact ? 1.2 : 1.6 });
        }
        if (idx < projects.length - 1) doc.moveDown(compact ? 0.24 : 0.36);
      });
    }

    const skills = Array.isArray(cvData.skills) ? cvData.skills : [];
    if (skills.length > 0) {
      drawSectionHeader(lang === 'en' ? 'Skills' : 'Habilidades');
      if (skills[0]?.group && skills[0]?.items) {
        skills.forEach((g: any) => {
          doc
            .font('Helvetica-Bold')
            .fontSize(compact ? 8.6 : 9.1)
            .fillColor(COLOR_DARK)
            .text(`${g.group}: `, MARGIN_X, doc.y, { continued: true, width: CONTENT_WIDTH });
          doc
            .font('Helvetica')
            .fontSize(compact ? 8.6 : 9.1)
            .fillColor(COLOR_BODY)
            .text(String(g.items), { lineGap: compact ? 1.1 : 1.5 });
          doc.moveDown(compact ? 0.16 : 0.24);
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
            .fontSize(compact ? 8.6 : 9.1)
            .fillColor(COLOR_DARK)
            .text(`${cat}: `, MARGIN_X, doc.y, { continued: true, width: CONTENT_WIDTH });
          doc
            .font('Helvetica')
            .fontSize(compact ? 8.6 : 9.1)
            .fillColor(COLOR_BODY)
            .text(items.join(', '), { lineGap: compact ? 1.1 : 1.5 });
          doc.moveDown(compact ? 0.16 : 0.24);
        });
      }
    }

    const education = Array.isArray(cvData.education) ? cvData.education : [];
    if (education.length > 0) {
      drawSectionHeader(lang === 'en' ? 'Education' : 'Educación');
      education.forEach((edu: any, idx: number) => {
        const parsed =
          typeof edu === 'string'
            ? splitEducationString(edu)
            : {
                degree: String(edu.degree || edu.title || ''),
                inst: String(edu.institution || edu.organization || ''),
                period: String(edu.period || edu.period_label || ''),
              };

        const yStart = doc.y;
        doc
          .font('Helvetica-Bold')
          .fontSize(compact ? 8.9 : 9.4)
          .fillColor(COLOR_DARK)
          .text(parsed.degree, MARGIN_X, yStart, { width: CONTENT_WIDTH - 110, lineBreak: false });
        if (parsed.period) {
          doc
            .font('Helvetica')
            .fontSize(8.6)
            .fillColor(COLOR_MUTED)
            .text(parsed.period, MARGIN_X, yStart + 0.5, { width: CONTENT_WIDTH, align: 'right' });
        }
        if (parsed.inst) {
          doc
            .font('Helvetica')
            .fontSize(compact ? 8.4 : 8.8)
            .fillColor(COLOR_BODY)
            .text(parsed.inst, MARGIN_X, doc.y + 1, { width: CONTENT_WIDTH });
        }
        if (idx < education.length - 1) doc.moveDown(compact ? 0.26 : 0.36);
      });
    }

    const languages = Array.isArray(cvData.languages) ? cvData.languages : [];
    if (languages.length > 0) {
      drawSectionHeader(lang === 'en' ? 'Languages' : 'Idiomas', 26);
      doc
        .font('Helvetica')
        .fontSize(compact ? 8.6 : 9.1)
        .fillColor(COLOR_BODY)
        .text(
          languages
            .map((l: any) =>
              typeof l === 'string' ? l : `${l.name || l.title}: ${l.level || l.period_label || ''}`
            )
            .join('   ·   '),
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
          .fontSize(9)
          .fillColor(COLOR_BODY)
          .text(`• ${text}`, MARGIN_X + 3, doc.y, { width: CONTENT_WIDTH - 3 });
        doc.moveDown(0.16);
      });
    }

    // Numeración discreta solo cuando el documento tiene 2 o más páginas (sin disparar salto automático)
    const range = doc.bufferedPageRange();
    if (range.count > 1) {
      for (let p = range.start; p < range.start + range.count; p++) {
        doc.switchToPage(p);
        const oldBottom = doc.page.margins.bottom;
        doc.page.margins.bottom = 0;
        doc
          .font('Helvetica')
          .fontSize(7.8)
          .fillColor(COLOR_MUTED)
          .text(
            `${fullName}  ·  ${lang === 'en' ? 'Page' : 'Página'} ${p - range.start + 1} / ${range.count}`,
            MARGIN_X,
            792 - 22,
            { width: CONTENT_WIDTH, align: 'right', lineBreak: false }
          );
        doc.page.margins.bottom = oldBottom;
      }
    }

    doc.end();
  });
}
