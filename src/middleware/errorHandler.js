'use strict';

function notFoundHandler(req, res) {
  if (req.originalUrl.startsWith('/api') || req.headers.accept?.includes('application/json')) {
    return res.status(404).json({ ok: false, error: 'Recurso no encontrado.' });
  }
  return res.status(404).send(`<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Página no encontrada | Posada Virgen del Valle</title>
  <link rel="stylesheet" href="/css/design-system.css" />
</head>
<body style="background:#FCFBF7;color:#1D352E;font-family:Commissioner,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:24px;">
  <main style="max-width:460px;text-align:center;background:#fff;border:1px solid #B1CCC2;border-radius:16px;padding:32px;box-shadow:0 8px 24px -6px rgba(29,53,46,0.08);">
    <p style="font-family:'Spline Sans Mono',monospace;color:#B4741D;margin:0 0 8px;">ERROR 404</p>
    <h1 style="font-family:'Crimson Pro',serif;font-size:32px;margin:0 0 12px;">Página no encontrada</h1>
    <p style="color:#4B635B;margin:0 0 24px;">La ruta que buscas no existe en Posada Eco Turística Virgen del Valle.</p>
    <a href="/" style="display:inline-block;background:#B4741D;color:#291600;font-weight:600;padding:12px 24px;border-radius:12px;text-decoration:none;">Volver al inicio</a>
  </main>
</body>
</html>`);
}

function errorHandler(err, req, res, _next) {
  console.error('[ERROR]', err);
  const status = err.status || (err.name === 'MulterError' ? 400 : 500);
  const message =
    err.name === 'MulterError'
      ? 'Archivo demasiado grande o inválido (máximo 8 MB).'
      : err.message || 'Ocurrió un error interno en el servidor.';

  if (req.originalUrl.startsWith('/api') || req.xhr || req.headers.accept?.includes('application/json')) {
    return res.status(status).json({ ok: false, error: message });
  }

  if (req.originalUrl.startsWith('/admin') && req.session?.adminAuthenticated) {
    req.session.flash = { type: 'error', message };
    return res.redirect(req.get('Referrer') || '/admin');
  }

  return res.status(status).send(`<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"/><title>Error | Posada Virgen del Valle</title></head>
<body style="background:#FCFBF7;color:#1D352E;font-family:sans-serif;padding:40px;text-align:center;">
  <h1>Ocurrió un inconveniente</h1>
  <p>${message.replace(/</g, '&lt;')}</p>
  <p><a href="/" style="color:#B4741D;">Volver al inicio</a></p>
</body>
</html>`);
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
