/**
 * @fileoverview API de listado (metadata sin BYTEA) y subida autenticada de medios a PostgreSQL.
 */
import { NextRequest, NextResponse } from 'next/server';
import {
  ALLOWED_MEDIA_TYPES,
  MAX_MEDIA_BYTES,
  MediaAssetModel,
  sanitizeAssetKey,
} from '@/models/MediaAssetModel';
import { getAuthUser } from '@/lib/auth';
import { errorResponse, successResponse } from '@/constants/api-responses';
import { optionsResponse, withCors } from '@/lib/cors';

export async function OPTIONS(req: NextRequest) {
  return optionsResponse(req.headers.get('origin'));
}

export async function GET(req: NextRequest) {
  const origin = req.headers.get('origin');
  try {
    const items = await MediaAssetModel.listMetadata(true);
    return successResponse(items, origin);
  } catch (err: any) {
    return errorResponse('Error al listar medios', 500, err.message, origin);
  }
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin');
  if (!getAuthUser(req)) {
    return errorResponse('No autorizado', 401, undefined, origin);
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    if (!file) {
      return errorResponse('No se envió archivo', 400, undefined, origin);
    }
    if (!ALLOWED_MEDIA_TYPES.has(file.type)) {
      return errorResponse('Tipo de archivo no permitido', 400, undefined, origin);
    }
    if (file.size === 0 || file.size > MAX_MEDIA_BYTES) {
      return errorResponse('El archivo debe pesar entre 1 byte y 10 MB', 400, undefined, origin);
    }

    const customKey = String(formData.get('asset_key') || file.name);
    const altText = formData.get('alt_text');
    const buffer = Buffer.from(await file.arrayBuffer());
    const saved = await MediaAssetModel.upsert({
      asset_key: sanitizeAssetKey(customKey),
      filename: file.name,
      mime_type: file.type,
      alt_text: typeof altText === 'string' && altText.trim() ? altText.trim() : null,
      content: buffer,
    });

    return withCors(NextResponse.json(saved, { status: 201 }), origin);
  } catch (err: any) {
    return errorResponse('Error al guardar medio', 500, err.message, origin);
  }
}
