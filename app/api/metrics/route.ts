/**
 * @fileoverview API de métricas destacadas del portafolio.
 */
import { NextRequest, NextResponse } from 'next/server';
import { PortfolioMetricModel } from '@/models/PortfolioMetricModel';
import { PortfolioMetricSchema } from '@/lib/schemas';
import { getAuthUser } from '@/lib/auth';
import { errorResponse } from '@/constants/api-responses';
import { optionsResponse, withCors } from '@/lib/cors';

export async function OPTIONS(req: NextRequest) {
  return optionsResponse(req.headers.get('origin'));
}

export async function GET(req: NextRequest) {
  const origin = req.headers.get('origin');
  try {
    const rows = await PortfolioMetricModel.getAll(true);
    return withCors(NextResponse.json(rows, { status: 200 }), origin);
  } catch (err: any) {
    return errorResponse('Error al listar métricas', 500, err.message, origin);
  }
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin');
  if (!getAuthUser(req)) return errorResponse('No autorizado', 401, undefined, origin);

  try {
    const body = await req.json();
    const parsed = PortfolioMetricSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse('Datos de métrica inválidos', 400, parsed.error.flatten(), origin);
    }
    const id = await PortfolioMetricModel.upsert(parsed.data);
    return withCors(
      NextResponse.json({ id, message: 'Métrica guardada' }, { status: 201 }),
      origin
    );
  } catch (err: any) {
    return errorResponse('Error al guardar métrica', 500, err.message, origin);
  }
}
