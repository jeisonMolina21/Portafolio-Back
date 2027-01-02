/**
 * @fileoverview Actualización y eliminación de filas individuales de `cv_entries` por `entry_key`.
 */
import { NextRequest } from 'next/server';
import { CvEntryModel } from '@/models/CvEntryModel';
import { CvEntrySchema } from '@/lib/schemas';
import { getAuthUser } from '@/lib/auth';
import { errorResponse, successResponse } from '@/constants/api-responses';
import { optionsResponse } from '@/lib/cors';

export async function OPTIONS(req: NextRequest) {
  return optionsResponse(req.headers.get('origin'));
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ key: string }> }
) {
  const origin = req.headers.get('origin');
  if (!getAuthUser(req)) return errorResponse('No autorizado', 401, null, origin);

  try {
    const { key } = await context.params;
    const body = await req.json();
    const parsed = CvEntrySchema.safeParse({ ...body, entry_key: key });
    if (!parsed.success) {
      return errorResponse('Datos inválidos', 400, parsed.error.flatten(), origin);
    }
    const id = await CvEntryModel.upsert(parsed.data);
    return successResponse({ id, entry_key: key, message: 'Entrada de CV actualizada' }, origin);
  } catch (err: any) {
    return errorResponse('Error al actualizar entrada de CV', 500, err.message, origin);
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ key: string }> }
) {
  const origin = req.headers.get('origin');
  if (!getAuthUser(req)) return errorResponse('No autorizado', 401, null, origin);

  try {
    const { key } = await context.params;
    await CvEntryModel.deleteByKey(key);
    return successResponse({ message: 'Entrada de CV eliminada' }, origin);
  } catch (err: any) {
    return errorResponse('Error al eliminar entrada de CV', 500, err.message, origin);
  }
}
