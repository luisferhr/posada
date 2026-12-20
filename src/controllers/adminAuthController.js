'use strict';

const { verifyAdminCredentials } = require('../middleware/auth');
const posadaConfig = require('../services/posadaConfig');

function renderLogin(req, res) {
  if (req.session && req.session.adminAuthenticated) {
    return res.redirect('/admin');
  }
  const error = req.session.loginError || null;
  delete req.session.loginError;
  return res.render('admin/login', {
    posada: posadaConfig,
    error,
  });
}

function handleLogin(req, res) {
  const { username, password } = req.body;
  if (verifyAdminCredentials(username, password)) {
    req.session.adminAuthenticated = true;
    req.session.adminUser = String(username).trim();
    return req.session.save(() => res.redirect('/admin'));
  }
  req.session.loginError = 'Usuario o contraseña incorrectos.';
  return req.session.save(() => res.redirect('/admin/login'));
}

function handleLogout(req, res) {
  req.session.destroy(() => {
    res.clearCookie('posada.sid');
    res.redirect('/admin/login');
  });
}

module.exports = {
  renderLogin,
  handleLogin,
  handleLogout,
};
