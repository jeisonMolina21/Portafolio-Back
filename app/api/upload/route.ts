/**
 * @fileoverview Endpoint de subida autenticada de archivos.
 * Almacena directamente en PostgreSQL (`media_assets`) para despliegue autónomo en
 * homeserver; usa Vercel Blob únicamente si `BLOB_READ_WRITE_TOKEN` está configurado.
 */
import { NextRequest, NextResponse } from 'next/server';
import { put } from '@vercel/blob';
import {
  ALLOWED_MEDIA_TYPES,
  MAX_MEDIA_BYTES,
  MediaAssetModel,
  sanitizeAssetKey,
} from '@/models/MediaAssetModel';
import { verifyToken } from '@/lib/auth';
import { withCors, optionsResponse } from '@/lib/cors';

export async function OPTIONS(req: NextRequest) {
  return optionsResponse(req.headers.get('origin'));
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin');
  try {
    const token = req.headers.get('Authorization')?.split(' ')[1];
    if (!token || !verifyToken(token)) {
      return withCors(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }), origin);
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    if (!file) {
      return withCors(NextResponse.json({ error: 'No file uploaded' }, { status: 400 }), origin);
    }
    if (!ALLOWED_MEDIA_TYPES.has(file.type)) {
      return withCors(
        NextResponse.json({ error: 'Tipo de archivo no permitido' }, { status: 400 }),
        origin
      );
    }
    if (file.size === 0 || file.size > MAX_MEDIA_BYTES) {
      return withCors(
        NextResponse.json({ error: 'El archivo supera el límite de 10MB' }, { status: 400 }),
        origin
      );
    }

    const blobToken =
      process.env.BLOB_READ_WRITE_TOKEN || process.env.TOKEN_DE_LECTURA_Y_ESCRITURA_DE_BLOB;
    if (blobToken) {
      const blob = await put(file.name, file, {
        access: 'public',
        addRandomSuffix: true,
        token: blobToken,
      });
      return withCors(
        NextResponse.json({ message: 'File uploaded successfully', url: blob.url }),
        origin
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const saved = await MediaAssetModel.upsert({
      asset_key: sanitizeAssetKey(file.name),
      filename: file.name,
      mime_type: file.type,
      content: buffer,
    });

    return withCors(
      NextResponse.json({
        message: 'File uploaded successfully to PostgreSQL',
        url: saved.url,
        asset_key: saved.asset_key,
      }),
      origin
    );
  } catch (error: any) {
    console.error('Upload error:', { message: error.message });
    return withCors(
      NextResponse.json({ error: 'Error uploading file', details: error.message }, { status: 500 }),
      origin
    );
  }
}
