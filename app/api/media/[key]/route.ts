/**
 * @fileoverview Entrega binaria cacheable (`ETag`/`304`, `nosniff`) y borrado lógico
 * de activos almacenados en PostgreSQL (`media_assets`).
 */
import { NextRequest, NextResponse } from 'next/server';
import { isValidAssetKey, MediaAssetModel } from '@/models/MediaAssetModel';
import { getAuthUser } from '@/lib/auth';
import { errorResponse, successResponse } from '@/constants/api-responses';
import { corsHeaders, optionsResponse } from '@/lib/cors';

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
    if (!isValidAssetKey(key)) {
      return errorResponse('Clave de recurso inválida', 400, undefined, origin);
    }

    const asset = await MediaAssetModel.getByKey(key);
    if (!asset) {
      return errorResponse('Recurso no encontrado', 404, undefined, origin);
    }

    const etag = `"${asset.sha256}"`;
    const headers: Record<string, string> = {
      ...corsHeaders(origin),
      'Content-Type': asset.mime_type,
      'Content-Length': String(asset.size_bytes),
      ETag: etag,
      'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
      'X-Content-Type-Options': 'nosniff',
    };

    if (req.headers.get('if-none-match') === etag) {
      return new NextResponse(null, { status: 304, headers });
    }

    return new NextResponse(new Uint8Array(asset.content), { status: 200, headers });
  } catch (err: any) {
    return errorResponse('Error al servir recurso multimedia', 500, err.message, origin);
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
    const deleted = await MediaAssetModel.softDelete(key);
    if (!deleted) {
      return errorResponse('Recurso no encontrado', 404, undefined, origin);
    }
    return successResponse({ asset_key: key, deleted: true }, origin);
  } catch (err: any) {
    return errorResponse('Error al eliminar recurso multimedia', 500, err.message, origin);
  }
}
