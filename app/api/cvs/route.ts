/**
 * @fileoverview API de documentos CV ATS estructurados por perfil (`fullstack`, `automation`, `cloud`).
 */
import { NextRequest, NextResponse } from 'next/server';
import { CvDocumentModel } from '@/models/CvDocumentModel';
import { CvDocumentSchema } from '@/lib/schemas';
import { getAuthUser } from '@/lib/auth';
import { errorResponse, successResponse } from '@/constants/api-responses';
import { optionsResponse, withCors } from '@/lib/cors';

export async function OPTIONS(req: NextRequest) {
  return optionsResponse(req.headers.get('origin'));
}

export async function GET(req: NextRequest) {
  const origin = req.headers.get('origin');
  const role = req.nextUrl.searchParams.get('role');
  try {
    if (role) {
      const item = await CvDocumentModel.getByRole(role);
      if (!item) return errorResponse('CV no encontrado', 404, undefined, origin);
      return withCors(NextResponse.json(item, { status: 200 }), origin);
    }
    const rows = await CvDocumentModel.getAll();
    return withCors(NextResponse.json(rows, { status: 200 }), origin);
  } catch (err: any) {
    return errorResponse('Error al consultar CVs', 500, err.message, origin);
  }
}

export async function PUT(req: NextRequest) {
  const origin = req.headers.get('origin');
  if (!getAuthUser(req)) return errorResponse('No autorizado', 401, undefined, origin);

  try {
    const body = await req.json();
    const parsed = CvDocumentSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse('Datos de CV inválidos', 400, parsed.error.flatten(), origin);
    }
    const id = await CvDocumentModel.upsert(parsed.data);
    return successResponse({ id, role_key: parsed.data.role_key, message: 'CV actualizado' }, origin);
  } catch (err: any) {
    return errorResponse('Error al actualizar CV', 500, err.message, origin);
  }
}
