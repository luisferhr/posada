'use strict';

require('dotenv').config();

const toBool = (value, fallback = false) => {
  if (value === undefined || value === null || value === '') return fallback;
  return ['true', '1', 'yes', 'on'].includes(String(value).trim().toLowerCase());
};

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: (process.env.NODE_ENV || 'development') === 'production',
  port: parseInt(process.env.PORT || '3000', 10),
  siteUrl: (process.env.SITE_URL || `http://localhost:${process.env.PORT || 3000}`).replace(/\/+$/, ''),
  databaseUrl: process.env.DATABASE_URL || '',
  databaseSsl: toBool(
    process.env.DATABASE_SSL,
    (process.env.NODE_ENV || 'development') === 'production'
  ),
  adminUser: process.env.ADMIN_USER || 'admin',
  adminPass: process.env.ADMIN_PASS || 'admin1234',
  sessionSecret: process.env.SESSION_SECRET || 'posada-virgen-del-valle-dev-session-secret',
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: toBool(process.env.SMTP_SECURE, false),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
  },
  mailTo: process.env.MAIL_TO || 'virgendelvalleriochico@gmail.com',
  mailFrom: process.env.MAIL_FROM || '"Posada Virgen del Valle" <virgendelvalleriochico@gmail.com>',
};

module.exports = env;
