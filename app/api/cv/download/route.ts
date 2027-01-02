/**
 * @fileoverview Descarga dinámica de CV PDF ATS generada directamente desde
 * la tabla maestra `cv_entries` en PostgreSQL (`?role=fullstack|automation|cloud|helpdesk`).
 */
import { NextRequest, NextResponse } from 'next/server';
import { CvEntryModel } from '@/models/CvEntryModel';
import { optionsResponse, withCors } from '@/lib/cors';
import { buildAtsPdf } from '@/lib/pdf';

export async function OPTIONS(req: NextRequest) {
  return optionsResponse(req.headers.get('origin'));
}

function normalizeRoleKey(raw: string): 'general' | 'fullstack' | 'automation' | 'cloud' {
  const val = raw.toLowerCase().trim();
  if (val === 'general' || val === 'integral' || val === 'todos' || val === 'all' || val === 'master') {
    return 'general';
  }
  if (val === 'automation' || val === 'automatizaciones' || val === 'automatizacion' || val === 'ia') {
    return 'automation';
  }
  if (val === 'cloud' || val === 'helpdesk' || val === 'soporte' || val === 'support' || val === 'cloudops') {
    return 'cloud';
  }
  return 'fullstack';
}

export async function GET(req: NextRequest) {
  const origin = req.headers.get('origin');

  try {
    const roleKey = normalizeRoleKey(req.nextUrl.searchParams.get('role') || 'fullstack');
    const lang = req.nextUrl.searchParams.get('lang') === 'en' ? 'en' : 'es';
    const entries = await CvEntryModel.getAll({ role: roleKey, activeOnly: true });

    if (!entries.length) {
      return withCors(new NextResponse('No hay entradas activas en cv_entries', { status: 404 }), origin);
    }

    const built = CvEntryModel.buildCvDocuments(entries).find((d) => d.role_key === roleKey);
    if (!built) {
      return withCors(new NextResponse('Perfil de CV no encontrado', { status: 404 }), origin);
    }

    const contact = entries.find((e) => e.section_type === 'contacto');
    const pdfData = {
      lang,
      profile: {
        full_name: contact?.title || 'Jeison Molina',
        title: built.headline,
        bio: built.summary,
        location: contact?.organization || 'Bogotá, Colombia',
        email: contact?.tags[0] || 'andreyyeisonmg@gmail.com',
        whatsapp: contact?.tags[1] || '+57 350 549 8014',
        linkedin: contact?.tags[2] || 'https://www.linkedin.com/in/jeison-molina12/',
        github: contact?.tags[3] || 'https://github.com/jeisonMolina21',
        portfolio_url: contact?.url || 'https://portafolio.markivo.site',
      },
      experience: built.experience,
      skills: built.skills,
      education: built.educationItems.map((e) => ({
        degree: e.title,
        institution: e.organization || '',
        period_label: e.period_label || '',
      })),
      projects: built.projects,
      languages: built.languages,
      certifications: built.certifications,
      compact: roleKey !== 'general',
    };

    const pdfBuffer = await buildAtsPdf(pdfData);
    return withCors(
      new NextResponse(pdfBuffer as any, {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `inline; filename="${built.download_name}"`,
          'Cache-Control': 'no-store',
        },
      }),
      origin
    );
  } catch (error: any) {
    console.error('Error serving dynamic CV PDF:', error);
    return withCors(new NextResponse('Internal Server Error', { status: 500 }), origin);
  }
}
