/**
 * @fileoverview Repositorio PostgreSQL para activos multimedia (`media_assets`).
 * Almacena binarios raster/video en `BYTEA` con validación estricta de clave y MIME
 * (sin SVG para evitar XSS almacenado) y ETag SHA-256 para caché HTTP eficiente.
 */
import crypto from 'crypto';
import pool from '@/lib/db';

export const ALLOWED_MEDIA_TYPES = new Set([
  'image/webp',
  'image/jpeg',
  'image/png',
  'image/gif',
  'video/mp4',
]);

export const MAX_MEDIA_BYTES = 10 * 1024 * 1024;
const ASSET_KEY_RE = /^[a-z0-9][a-z0-9._-]{0,127}$/;

export interface MediaAssetMeta {
  id: number;
  asset_key: string;
  filename: string;
  mime_type: string;
  size_bytes: number;
  alt_text: string | null;
  sha256: string;
  is_active: boolean;
  url: string;
  updated_at: string;
}

export interface MediaAssetRecord extends MediaAssetMeta {
  content: Buffer;
}

export function isValidAssetKey(key: string): boolean {
  return ASSET_KEY_RE.test(key) && !key.includes('..');
}

export function sanitizeAssetKey(rawName: string): string {
  const base = rawName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/\.{2,}/g, '.')
    .replace(/^[^a-z0-9]+/, '')
    .replace(/-+/g, '-')
    .slice(0, 128);
  return base && isValidAssetKey(base) ? base : `asset-${Date.now()}`;
}

export class MediaAssetModel {
  static async listMetadata(activeOnly = true): Promise<MediaAssetMeta[]> {
    const where = activeOnly ? 'WHERE is_active = true' : '';
    const [rows]: any = await pool.query(
      `SELECT id, asset_key, filename, mime_type, size_bytes, alt_text, sha256, is_active, updated_at
       FROM media_assets ${where}
       ORDER BY asset_key ASC`
    );
    return (rows || []).map((r: any) => ({
      id: Number(r.id),
      asset_key: String(r.asset_key),
      filename: String(r.filename),
      mime_type: String(r.mime_type),
      size_bytes: Number(r.size_bytes),
      alt_text: r.alt_text ? String(r.alt_text) : null,
      sha256: String(r.sha256),
      is_active: Boolean(r.is_active),
      url: `/api/media/${r.asset_key}`,
      updated_at: String(r.updated_at),
    }));
  }

  static async getByKey(assetKey: string): Promise<MediaAssetRecord | null> {
    if (!isValidAssetKey(assetKey)) return null;
    const [rows]: any = await pool.query(
      `SELECT id, asset_key, filename, mime_type, size_bytes, alt_text, sha256, content, is_active, updated_at
       FROM media_assets
       WHERE asset_key = ? AND is_active = true
       LIMIT 1`,
      [assetKey]
    );
    const r = rows?.[0];
    if (!r) return null;
    return {
      id: Number(r.id),
      asset_key: String(r.asset_key),
      filename: String(r.filename),
      mime_type: String(r.mime_type),
      size_bytes: Number(r.size_bytes),
      alt_text: r.alt_text ? String(r.alt_text) : null,
      sha256: String(r.sha256),
      content: Buffer.isBuffer(r.content) ? r.content : Buffer.from(r.content),
      is_active: Boolean(r.is_active),
      url: `/api/media/${r.asset_key}`,
      updated_at: String(r.updated_at),
    };
  }

  static async upsert(input: {
    asset_key: string;
    filename: string;
    mime_type: string;
    alt_text?: string | null;
    content: Buffer;
  }): Promise<MediaAssetMeta> {
    if (!isValidAssetKey(input.asset_key)) {
      throw new Error('asset_key inválido');
    }
    if (!ALLOWED_MEDIA_TYPES.has(input.mime_type)) {
      throw new Error('Tipo MIME no permitido');
    }
    if (!input.content.length || input.content.length > MAX_MEDIA_BYTES) {
      throw new Error('Tamaño de archivo fuera de rango');
    }

    const sha256 = crypto.createHash('sha256').update(input.content).digest('hex');
    const [rows]: any = await pool.query(
      `INSERT INTO media_assets (asset_key, filename, mime_type, size_bytes, alt_text, sha256, content, is_active, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, true, now())
       ON CONFLICT (asset_key) DO UPDATE SET
         filename = EXCLUDED.filename,
         mime_type = EXCLUDED.mime_type,
         size_bytes = EXCLUDED.size_bytes,
         alt_text = COALESCE(EXCLUDED.alt_text, media_assets.alt_text),
         sha256 = EXCLUDED.sha256,
         content = EXCLUDED.content,
         is_active = true,
         updated_at = now()
       RETURNING id, asset_key, filename, mime_type, size_bytes, alt_text, sha256, is_active, updated_at`,
      [
        input.asset_key,
        input.filename,
        input.mime_type,
        input.content.length,
        input.alt_text ?? null,
        sha256,
        input.content,
      ]
    );
    const saved = rows?.[0];
    if (saved && saved.asset_key) {
      return {
        id: Number(saved.id),
        asset_key: String(saved.asset_key),
        filename: String(saved.filename),
        mime_type: String(saved.mime_type),
        size_bytes: Number(saved.size_bytes),
        alt_text: saved.alt_text ? String(saved.alt_text) : null,
        sha256: String(saved.sha256),
        is_active: Boolean(saved.is_active),
        url: `/api/media/${saved.asset_key}`,
        updated_at: String(saved.updated_at),
      };
    }

    const reloaded = await this.getByKey(input.asset_key);
    if (!reloaded) throw new Error('No se pudo confirmar el guardado en media_assets');
    const { content: _omitted, ...meta } = reloaded;
    return meta;
  }

  static async softDelete(assetKey: string): Promise<boolean> {
    if (!isValidAssetKey(assetKey)) return false;
    const [rows]: any = await pool.query(
      `UPDATE media_assets SET is_active = false, updated_at = now() WHERE asset_key = ? RETURNING id`,
      [assetKey]
    );
    return Array.isArray(rows) && rows.length > 0;
  }
}
