/**
 * @fileoverview Generación dinámica de CV PDF protegida con API Key desde entorno
 * (fail-closed, comparación en tiempo constante) y CORS estricto.
 */
import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { PortfolioService } from '@/services/PortfolioService';
import { errorResponse } from '@/constants/api-responses';
import { optionsResponse, withCors } from '@/lib/cors';
import { buildAtsPdf } from '@/lib/pdf';

function isValidApiKey(provided: string | null): boolean {
  const expected = process.env.API_KEY;
  if (!expected || !provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function OPTIONS(req: NextRequest) {
  return optionsResponse(req.headers.get('origin'));
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin');

  if (!process.env.API_KEY) {
    return errorResponse('API_KEY no configurada en el servidor', 503, undefined, origin);
  }

  const provided = req.headers.get('x-api-key') || req.nextUrl.searchParams.get('key');
  if (!isValidApiKey(provided)) {
    return withCors(new NextResponse('Unauthorized: Invalid API Key', { status: 401 }), origin);
  }

  try {
    const body = await req.json().catch(() => ({}));
    const lang = body.lang === 'en' ? 'en' : 'es';
    const baseSummary = await PortfolioService.getFullSummary(lang);

    const mergedData = {
      lang,
      profile: {
        ...baseSummary.profile,
        ...(body.profile || {}),
      },
      experience: body.experience || baseSummary.experience,
      skills: body.skills || baseSummary.skills,
      projects: body.projects || baseSummary.projects,
      education: body.education || baseSummary.education,
    };

    const pdfBuffer = await buildAtsPdf(mergedData);
    return withCors(
      new NextResponse(pdfBuffer as any, {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="cv-${lang}.pdf"`,
        },
      }),
      origin
    );
  } catch (error: any) {
    console.error('Error generating dynamic CV:', error);
    return errorResponse('Error generating dynamic CV', 500, error.message, origin);
  }
}
