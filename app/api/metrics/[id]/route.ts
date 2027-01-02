/**
 * @fileoverview Eliminación de una métrica destacada por ID.
 */
import { NextRequest } from 'next/server';
import { PortfolioMetricModel } from '@/models/PortfolioMetricModel';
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
    await PortfolioMetricModel.delete(numId);
    return successResponse({ message: 'Métrica eliminada' }, origin);
  } catch (err: any) {
    return errorResponse('Error al eliminar métrica', 500, err.message, origin);
  }
}
