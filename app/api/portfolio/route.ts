/**
 * @fileoverview Endpoint unificado de lectura pública del portafolio respaldado por PostgreSQL.
 * Consumido tanto por Astro SSG en build-time como por hidratación runtime en el navegador.
 */
import { NextRequest, NextResponse } from 'next/server';
import { PortfolioService } from '@/services/PortfolioService';
import { errorResponse } from '@/constants/api-responses';
import { optionsResponse, withCors } from '@/lib/cors';

export async function OPTIONS(req: NextRequest) {
  return optionsResponse(req.headers.get('origin'));
}

export async function GET(req: NextRequest) {
  const origin = req.headers.get('origin');
  const langParam = req.nextUrl.searchParams.get('lang');
  const lang = langParam === 'en' ? 'en' : 'es';

  try {
    const payload = await PortfolioService.getPortfolioPayload(lang);
    const response = NextResponse.json(payload, { status: 200 });
    response.headers.set('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    return withCors(response, origin);
  } catch (err: any) {
    console.error('Error en GET /api/portfolio:', err);
    return errorResponse('Error al obtener datos del portafolio', 500, err.message, origin);
  }
}
