/**
 * @fileoverview Gestión JWT fail-closed (sin secreto fallback embebido en código).
 */
import jwt from 'jsonwebtoken';
import { NextRequest } from 'next/server';

export interface UserToken {
  userId: number;
  username: string;
}

/**
 * Obtiene el secreto JWT desde variables de entorno.
 * @throws Error si `JWT_SECRET` / `JWT_SECRETO` no está configurado.
 */
function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET || process.env.JWT_SECRETO;
  if (!secret || secret.trim().length < 16) {
    throw new Error('JWT_SECRET no configurado o demasiado corto en variables de entorno.');
  }
  return secret;
}

/**
 * Firma un token JWT con expiración de 1 día.
 * @param payload - Identidad autenticada del usuario.
 * @returns Token JWT firmado.
 */
export const signToken = (payload: UserToken): string => {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '1d' });
};

/**
 * Verifica un JWT y devuelve el payload o `null` si es inválido o falta secreto.
 * @param token - Cadena Bearer JWT.
 * @returns Payload decodificado o `null`.
 */
export const verifyToken = (token: string): UserToken | null => {
  try {
    return jwt.verify(token, getJwtSecret()) as UserToken;
  } catch {
    return null;
  }
};

/**
 * Extrae y valida el usuario autenticado desde el header `Authorization`.
 * @param req - Petición Next.js entrante.
 * @returns Token verificado o `null`.
 */
export const getAuthUser = (req: NextRequest): UserToken | null => {
  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;

  const token = authHeader.slice(7).trim();
  return verifyToken(token);
};
