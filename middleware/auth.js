// Verifica se o cliente está autenticado
function requireAuth(req, res, next) {
  if (req.isAuthenticated()) return next();
  res.status(401).json({ erro: 'Não autenticado. Faça login primeiro.' });
}

// Verifica se é o admin (a tua mãe)
function requireAdmin(req, res, next) {
  if (req.isAuthenticated() && req.user.email === process.env.ADMIN_EMAIL) return next();
  res.status(403).json({ erro: 'Acesso negado.' });
}

module.exports = { requireAuth, requireAdmin };
