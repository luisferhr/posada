'use strict';

const crypto = require('crypto');
const env = require('../config/env');

function safeCompare(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length) {
    // Timing-safe length equalization
    const dummy = Buffer.alloc(bufA.length);
    crypto.timingSafeEqual(bufA, dummy);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyAdminCredentials(username, password) {
  const userOk = safeCompare(username, env.adminUser);
  const passOk = safeCompare(password, env.adminPass);
  return userOk && passOk;
}

function requireAdminAuth(req, res, next) {
  if (req.session && req.session.adminAuthenticated) {
    res.locals.adminUser = req.session.adminUser || env.adminUser;
    return next();
  }
  if (req.originalUrl.startsWith('/admin/api') || req.xhr || req.headers.accept?.includes('application/json')) {
    return res.status(401).json({ ok: false, error: 'Sesión administrativa requerida.' });
  }
  return res.redirect('/admin/login');
}

module.exports = {
  verifyAdminCredentials,
  requireAdminAuth,
};
