import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { NextRequest } from 'next/server';

const JWT_SECRET = process.env.JWT_SECRET || 'advortex-secure-jwt-key-2026-production-ready';
const TOKEN_COOKIE_NAME = 'advortex_auth_token';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'advertiser' | 'publisher' | 'admin';
  balance: number;
  company?: string;
}

export interface JWTPayload {
  userId: string;
  email: string;
  role: 'advertiser' | 'publisher' | 'admin';
  iat?: number;
  exp?: number;
}

/**
 * Hash a plain text password with bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

/**
 * Verify a plain text password against a bcrypt hash
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  try {
    // If hash starts with $2 (bcrypt), use bcrypt.compare
    if (hash.startsWith('$2')) {
      return await bcrypt.compare(password, hash);
    }
    // Fallback for simple legacy development passwords if any
    return password === hash;
  } catch (error) {
    console.error('Password verification error:', error);
    return false;
  }
}

/**
 * Sign a JWT token for a user session (valid for 30 days)
 */
export function signAuthToken(user: { id: string; email: string; role: string }): string {
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
}

/**
 * Verify and decode a JWT token
 */
export function verifyAuthToken(token: string): JWTPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JWTPayload;
    return decoded;
  } catch (error) {
    return null;
  }
}

/**
 * Extract authenticated user session from NextRequest (Cookie or Authorization Bearer header)
 */
export function getAuthUserFromRequest(req: NextRequest): JWTPayload | null {
  // 1. Check Authorization Bearer Header
  const authHeader = req.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7).trim();
    const payload = verifyAuthToken(token);
    if (payload) return payload;
  }

  // 2. Check Cookie
  const cookie = req.cookies.get(TOKEN_COOKIE_NAME);
  if (cookie && cookie.value) {
    const payload = verifyAuthToken(cookie.value);
    if (payload) return payload;
  }

  return null;
}

export { TOKEN_COOKIE_NAME };
