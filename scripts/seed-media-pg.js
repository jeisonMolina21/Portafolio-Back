/**
 * @fileoverview Carga idempotente de las imágenes activas del portafolio (WebP/JPG/PNG)
 * dentro de la tabla PostgreSQL `media_assets` (`BYTEA`), con hash SHA-256.
 * Uso: `node scripts/seed-media-pg.js [--dir <ruta_carpeta>]`
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const ACTIVE_ASSETS = [
  ['profile-cutout.webp', 'image/webp', 'Retrato recortado de Jeison Molina'],
  ['profile-photo.jpg', 'image/jpeg', 'Fotografía de perfil de Jeison Molina'],
  ['og-image.jpg', 'image/jpeg', 'Imagen OpenGraph del portafolio'],
  ['marketify-hero.webp', 'image/webp', 'Portada de la tienda e-commerce Marketify'],
  ['marketify-hero.jpg', 'image/jpeg', 'Portada de la tienda e-commerce Marketify'],
  ['marketify-admin.webp', 'image/webp', 'Panel administrativo de analíticas en Marketify'],
  ['marketify-admin.jpg', 'image/jpeg', 'Panel administrativo de analíticas en Marketify'],
  ['corecredential-dark.webp', 'image/webp', 'Portada SaaS de carnets digitales CoreCredential'],
  ['corecredential-dark.jpg', 'image/jpeg', 'Portada SaaS de carnets digitales CoreCredential'],
  ['corecredential-preview.webp', 'image/webp', 'Vista administrativa HTML de CoreCredential'],
  ['corecredential-preview.png', 'image/png', 'Vista administrativa HTML de CoreCredential'],
  ['urbanos-preview.webp', 'image/webp', 'Portada real de Villa MCJ en Guamal, Meta'],
  ['urbanos-preview.jpg', 'image/jpeg', 'Portada real de Villa MCJ en Guamal, Meta'],
  ['guamal-reservas.webp', 'image/webp', 'Buscador real de disponibilidad en Guamal Mini Barrio'],
  ['guamal-reservas.jpg', 'image/jpeg', 'Buscador real de disponibilidad en Guamal Mini Barrio'],
  ['kairos-dashboard.webp', 'image/webp', 'Vista del pipeline biométrico Kairós'],
  ['kairos-dashboard.jpg', 'image/jpeg', 'Vista del pipeline biométrico Kairós'],
  ['hermes-dashboard.webp', 'image/webp', 'Orquestación de flujos en el homeserver'],
  ['hermes-dashboard.jpg', 'image/jpeg', 'Orquestación de flujos en el homeserver'],
  ['homeserver-bentopdf.webp', 'image/webp', 'BentoPDF autohospedado sobre Docker'],
  ['homeserver-bentopdf.jpg', 'image/jpeg', 'BentoPDF autohospedado sobre Docker'],
];

function createPgPool() {
  const url = process.env.DATABASE_URL || '';
  let host = process.env.DB_HOST || 'localhost';
  if (url) {
    try {
      host = new URL(url).hostname;
    } catch {
      // mantiene DB_HOST
    }
  }
  const isLocal =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === 'n8n-postgres' ||
    host.startsWith('172.');
  const useSsl = process.env.DB_SSL !== 'false' && !isLocal;

  return new Pool(
    url
      ? { connectionString: url, ssl: useSsl ? { rejectUnauthorized: false } : false }
      : {
          host,
          port: parseInt(process.env.DB_PORT || '5432', 10),
          user: process.env.DB_USER,
          password: process.env.DB_PASSWORD,
          database: process.env.DB_NAME,
          ssl: useSsl ? { rejectUnauthorized: false } : false,
        }
  );
}

async function run() {
  const dirFlagIdx = process.argv.indexOf('--dir');
  const sourceDir =
    dirFlagIdx !== -1 && process.argv[dirFlagIdx + 1]
      ? path.resolve(process.argv[dirFlagIdx + 1])
      : path.resolve(__dirname, '../../frontend/public');

  const pool = createPgPool();
  const client = await pool.connect();

  try {
    const schemaSql = fs.readFileSync(path.join(__dirname, '../database/schema.pg.sql'), 'utf8');
    await client.query('BEGIN');
    await client.query(schemaSql);

    let totalBytes = 0;
    let uploaded = 0;
    for (const [filename, mimeType, altText] of ACTIVE_ASSETS) {
      const filePath = path.join(sourceDir, filename);
      if (!fs.existsSync(filePath)) {
        throw new Error(`Archivo requerido no encontrado: ${filePath}`);
      }
      const content = fs.readFileSync(filePath);
      const sha256 = crypto.createHash('sha256').update(content).digest('hex');

      await client.query(
        `INSERT INTO media_assets (asset_key, filename, mime_type, size_bytes, alt_text, sha256, content, is_active, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,true,now())
         ON CONFLICT (asset_key) DO UPDATE SET
           filename = EXCLUDED.filename,
           mime_type = EXCLUDED.mime_type,
           size_bytes = EXCLUDED.size_bytes,
           alt_text = EXCLUDED.alt_text,
           sha256 = EXCLUDED.sha256,
           content = EXCLUDED.content,
           is_active = true,
           updated_at = now()`,
        [filename, filename, mimeType, content.length, altText, sha256, content]
      );
      totalBytes += content.length;
      uploaded += 1;
    }

    await client.query('COMMIT');
    console.log(
      `media_assets OK: ${uploaded} archivos cargados (${(totalBytes / 1024 / 1024).toFixed(2)} MB).`
    );
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error cargando media_assets:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

run();
