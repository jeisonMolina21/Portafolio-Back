/**
 * @fileoverview API pública/administrativa del índice de repositorios verificados.
 */
import { NextRequest, NextResponse } from 'next/server';
import { ArchiveRepoModel } from '@/models/ArchiveRepoModel';
import { ArchiveRepoSchema } from '@/lib/schemas';
import { getAuthUser } from '@/lib/auth';
import { errorResponse } from '@/constants/api-responses';
import { optionsResponse, withCors } from '@/lib/cors';

export async function OPTIONS(req: NextRequest) {
  return optionsResponse(req.headers.get('origin'));
}

export async function GET(req: NextRequest) {
  const origin = req.headers.get('origin');
  try {
    const rows = await ArchiveRepoModel.getAll(true);
    return withCors(NextResponse.json(rows, { status: 200 }), origin);
  } catch (err: any) {
    return errorResponse('Error al listar repositorios', 500, err.message, origin);
  }
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin');
  if (!getAuthUser(req)) return errorResponse('No autorizado', 401, undefined, origin);

  try {
    const body = await req.json();
    const parsed = ArchiveRepoSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse('Datos de repositorio inválidos', 400, parsed.error.flatten(), origin);
    }
    const id = await ArchiveRepoModel.upsert(parsed.data);
    return withCors(
      NextResponse.json({ id, message: 'Repositorio guardado' }, { status: 201 }),
      origin
    );
  } catch (err: any) {
    return errorResponse('Error al guardar repositorio', 500, err.message, origin);
  }
}
