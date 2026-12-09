const crypto = require('crypto');

const AUTH_SECRET = process.env.AUTH_SECRET || 'kafeina_erp_secure_token_secret_2026';
const TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 hari

const base64UrlEncode = (strOrBuf) => {
  return Buffer.from(strOrBuf)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
};

const base64UrlDecode = (str) => {
  let padded = str.replace(/-/g, '+').replace(/_/g, '/');
  while (padded.length % 4 !== 0) {
    padded += '=';
  }
  return Buffer.from(padded, 'base64').toString('utf8');
};

/**
 * Menghasilkan token autentikasi HMAC-SHA256 stateless (kompatibel Vercel Serverless)
 */
const generateAuthToken = (user) => {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload = {
    id_user: user.id_user,
    username: user.username,
    role: String(user.role || '').toUpperCase(),
    iat: nowSec,
    exp: nowSec + TOKEN_TTL_SECONDS
  };

  const payloadB64 = base64UrlEncode(JSON.stringify(payload));
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(payloadB64).digest();
  const sigB64 = base64UrlEncode(sig);

  return `${payloadB64}.${sigB64}`;
};

/**
 * Memverifikasi token autentikasi
 */
const verifyAuthToken = (token) => {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', AUTH_SECRET).update(payloadB64).digest()
  );

  const sigBuf = Buffer.from(sigB64);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(base64UrlDecode(payloadB64));
    const nowSec = Math.floor(Date.now() / 1000);
    if (!payload || !payload.role || (payload.exp && payload.exp < nowSec)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
};

/**
 * Middleware: Wajib autentikasi via header Authorization: Bearer <token>
 */
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization || req.headers['x-auth-token'] || '';
  let token = '';

  if (typeof authHeader === 'string' && authHeader.toLowerCase().startsWith('bearer ')) {
    token = authHeader.slice(7).trim();
  } else if (typeof authHeader === 'string') {
    token = authHeader.trim();
  }

  const decoded = verifyAuthToken(token);
  if (!decoded) {
    return res.status(401).json({
      success: false,
      message: 'Akses ditolak. Sesi tidak valid atau telah berakhir. Silakan login terlebih dahulu.'
    });
  }

  req.user = decoded;
  next();
};

/**
 * Middleware: Otorisasi berbasis Role pengguna
 */
const authorizeRoles = (...allowedRoles) => {
  const normalizedAllowed = allowedRoles.map((r) => String(r).toUpperCase());
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Autentikasi diperlukan untuk mengakses endpoint ini.'
      });
    }

    const userRole = String(req.user.role || '').toUpperCase();
    if (!normalizedAllowed.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: `Akses ditolak. Role '${userRole}' tidak diizinkan mengakses sumber daya ini.`
      });
    }

    next();
  };
};

module.exports = {
  generateAuthToken,
  verifyAuthToken,
  authenticate,
  authorizeRoles
};

