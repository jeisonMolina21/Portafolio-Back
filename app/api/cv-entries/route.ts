/**
 * @fileoverview API de lectura/escritura sobre la tabla maestra `cv_entries`.
 * Permite filtrar por perfil (`?role=fullstack|automation|cloud`) y por área/sección
 * (`?section=contacto|sobre_mi|experiencia|academico|habilidad|proyecto|certificacion|idioma`).
 */
import { NextRequest, NextResponse } from 'next/server';
import { CvEntryModel } from '@/models/CvEntryModel';
import { CvEntrySchema } from '@/lib/schemas';
import { getAuthUser } from '@/lib/auth';
import { errorResponse } from '@/constants/api-responses';
import { optionsResponse, withCors } from '@/lib/cors';

export async function OPTIONS(req: NextRequest) {
  return optionsResponse(req.headers.get('origin'));
}

export async function GET(req: NextRequest) {
  const origin = req.headers.get('origin');
  const role = req.nextUrl.searchParams.get('role');
  const section = req.nextUrl.searchParams.get('section');
  const includeInactive =
    req.nextUrl.searchParams.get('all') === 'true' && Boolean(getAuthUser(req));

  try {
    const rows = await CvEntryModel.getAll({
      role,
      section,
      activeOnly: !includeInactive,
    });
    return withCors(NextResponse.json(rows, { status: 200 }), origin);
  } catch (err: any) {
    return errorResponse('Error al consultar cv_entries', 500, err.message, origin);
  }
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin');
  if (!getAuthUser(req)) return errorResponse('No autorizado', 401, null, origin);

  try {
    const body = await req.json();
    const parsed = CvEntrySchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse('Datos de entrada de CV inválidos', 400, parsed.error.flatten(), origin);
    }
    const id = await CvEntryModel.upsert(parsed.data);
    return withCors(
      NextResponse.json({ id, entry_key: parsed.data.entry_key, message: 'Entrada de CV guardada' }, { status: 201 }),
      origin
    );
  } catch (err: any) {
    return errorResponse('Error al guardar entrada de CV', 500, err.message, origin);
  }
}
