/**
 * @fileoverview API CRUD de workflows, agentes IA y servicios del homeserver.
 * GET público para el workbench del portafolio; POST protegido con JWT (o x-api-key n8n).
 */
import { NextRequest, NextResponse } from 'next/server';
import { AgentWorkflowModel } from '@/models/AgentWorkflowModel';
import { AgentWorkflowSchema } from '@/lib/schemas';
import { getAuthUser } from '@/lib/auth';
import { errorResponse } from '@/constants/api-responses';
import { optionsResponse, withCors } from '@/lib/cors';

export async function OPTIONS(req: NextRequest) {
  return optionsResponse(req.headers.get('origin'));
}

export async function GET(req: NextRequest) {
  const origin = req.headers.get('origin');
  const includeInactive =
    req.nextUrl.searchParams.get('all') === 'true' && Boolean(getAuthUser(req));
  try {
    const rows = await AgentWorkflowModel.getAll(!includeInactive);
    return withCors(NextResponse.json(rows, { status: 200 }), origin);
  } catch (err: any) {
    return errorResponse('Error al listar workflows del homeserver', 500, err.message, origin);
  }
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin');
  if (!getAuthUser(req)) {
    return errorResponse('No autorizado', 401, undefined, origin);
  }

  try {
    const body = await req.json();
    const parsed = AgentWorkflowSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse('Datos de workflow inválidos', 400, parsed.error.flatten(), origin);
    }
    const id = await AgentWorkflowModel.upsert(parsed.data);
    return withCors(
      NextResponse.json({ id, workflow_key: parsed.data.workflow_key, message: 'Workflow guardado' }, { status: 201 }),
      origin
    );
  } catch (err: any) {
    return errorResponse('Error al guardar workflow', 500, err.message, origin);
  }
}
