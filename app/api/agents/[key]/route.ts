/**
 * @fileoverview API de detalle, actualización y eliminación de un workflow por `workflow_key`.
 */
import { NextRequest, NextResponse } from 'next/server';
import { AgentWorkflowModel } from '@/models/AgentWorkflowModel';
import { AgentWorkflowSchema } from '@/lib/schemas';
import { getAuthUser } from '@/lib/auth';
import { errorResponse, successResponse } from '@/constants/api-responses';
import { optionsResponse, withCors } from '@/lib/cors';

export async function OPTIONS(req: NextRequest) {
  return optionsResponse(req.headers.get('origin'));
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ key: string }> }
) {
  const origin = req.headers.get('origin');
  try {
    const { key } = await context.params;
    const item = await AgentWorkflowModel.getByKey(key);
    if (!item) return errorResponse('Workflow no encontrado', 404, undefined, origin);
    return withCors(NextResponse.json(item, { status: 200 }), origin);
  } catch (err: any) {
    return errorResponse('Error al obtener workflow', 500, err.message, origin);
  }
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ key: string }> }
) {
  const origin = req.headers.get('origin');
  if (!getAuthUser(req)) {
    return errorResponse('No autorizado', 401, undefined, origin);
  }

  try {
    const { key } = await context.params;
    const body = await req.json();
    const parsed = AgentWorkflowSchema.safeParse({ ...body, workflow_key: key });
    if (!parsed.success) {
      return errorResponse('Datos inválidos', 400, parsed.error.flatten(), origin);
    }
    const id = await AgentWorkflowModel.upsert(parsed.data);
    return successResponse({ id, workflow_key: key, message: 'Workflow actualizado' }, origin);
  } catch (err: any) {
    return errorResponse('Error al actualizar workflow', 500, err.message, origin);
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ key: string }> }
) {
  const origin = req.headers.get('origin');
  if (!getAuthUser(req)) {
    return errorResponse('No autorizado', 401, undefined, origin);
  }

  try {
    const { key } = await context.params;
    await AgentWorkflowModel.deleteByKey(key);
    return successResponse({ message: 'Workflow eliminado' }, origin);
  } catch (err: any) {
    return errorResponse('Error al eliminar workflow', 500, err.message, origin);
  }
}
