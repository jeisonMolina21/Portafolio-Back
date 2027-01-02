/**
 * @fileoverview Utilidades compartidas del backend: parseo de URL PostgreSQL/MySQL,
 * escape de expresiones regulares y política CORS estricta con soporte a `portafolio.markivo.site`.
 */

const DEFAULT_ALLOWED_ORIGINS = [
  'https://portafolio.markivo.site',
  'http://localhost:4321',
  'http://127.0.0.1:4321',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
];

/**
 * Convierte una URL de conexión PostgreSQL o MySQL en opciones estructuradas.
 * Usa puerto 5432 por defecto para PostgreSQL y desactiva SSL en hosts locales/internos.
 * @param url - Cadena de conexión (`postgresql://...` o `mysql://...`).
 * @returns Configuración de pool o `null` si la URL está vacía o inválida.
 */
export const parseDatabaseUrl = (url: string) => {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname;
    const isPostgres = parsed.protocol.startsWith('postgres');
    const defaultPort = isPostgres ? 5432 : 3306;
    const isInternalHost =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === 'n8n-postgres' ||
      host === 'mariadb' ||
      host === 'mariadb_prod' ||
      host.startsWith('172.');
    const useSsl =
      process.env.DB_SSL !== 'false' &&
      (url.includes('ssl=true') || url.includes('sslmode=require') || !isInternalHost);

    return {
      host,
      port: parsed.port ? parseInt(parsed.port, 10) : defaultPort,
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: parsed.pathname.replace(/^\//, ''),
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
    };
  } catch (err) {
    console.error('Failed to parse database connection URL:', err);
    return null;
  }
};

/**
 * Escapa metacaracteres para interpolación segura dentro de `RegExp`.
 */
export const escapeRegex = (str: string): string => {
  return str.replace(/[/\-\\^$*+?.()|[\]{}]/g, '\\$&');
};

/**
 * Obtiene el conjunto de orígenes permitidos desde `FRONTEND_URL` y `CORS_ORIGINS`.
 */
function getAllowedOrigins(): string[] {
  const configured = [process.env.FRONTEND_URL, process.env.CORS_ORIGINS]
    .filter(Boolean)
    .flatMap((raw) => (raw as string).split(','))
    .map((item) => item.trim().replace(/\/$/, ''))
    .filter(Boolean);
  return Array.from(new Set([...DEFAULT_ALLOWED_ORIGINS, ...configured]));
}

/**
 * Genera cabeceras CORS estrictas sin combinar `*` con credenciales.
 * Permite `portafolio.markivo.site`, localhost, `127.0.0.1`, previews `.vercel.app` y
 * cualquier origen listado en `FRONTEND_URL`/`CORS_ORIGINS`.
 * @param origin - Cabecera `Origin` de la petición.
 */
export const getCorsHeaders = (origin?: string | null): Record<string, string> => {
  const allowlist = getAllowedOrigins();
  const normalized = origin ? origin.replace(/\/$/, '') : '';
  const isLocal =
    normalized.startsWith('http://localhost:') || normalized.startsWith('http://127.0.0.1:');
  const isVercel = normalized.endsWith('.vercel.app');
  const isAllowed = Boolean(normalized) && (allowlist.includes(normalized) || isLocal || isVercel);
  const allowedOrigin = isAllowed ? normalized : allowlist[0];

  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    Vary: 'Origin',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With, X-Api-Key',
    'Access-Control-Max-Age': '86400',
  };
};
