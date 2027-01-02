/**
 * @fileoverview Eliminación de una entrada del índice de repositorios por ID.
 */
import { NextRequest } from 'next/server';
import { ArchiveRepoModel } from '@/models/ArchiveRepoModel';
import { getAuthUser } from '@/lib/auth';
import { errorResponse, successResponse } from '@/constants/api-responses';
import { optionsResponse } from '@/lib/cors';

export async function OPTIONS(req: NextRequest) {
  return optionsResponse(req.headers.get('origin'));
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const origin = req.headers.get('origin');
  if (!getAuthUser(req)) return errorResponse('No autorizado', 401, undefined, origin);

  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return errorResponse('ID inválido', 400, undefined, origin);
  }

  try {
    await ArchiveRepoModel.delete(numId);
    return successResponse({ message: 'Repositorio eliminado' }, origin);
  } catch (err: any) {
    return errorResponse('Error al eliminar repositorio', 500, err.message, origin);
  }
}
