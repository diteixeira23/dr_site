const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const passport = require('passport');
const db = require('../db');

// ─── REGISTO ────────────────────────────────────────────────────────────────
router.post('/register', async (req, res) => {
  const { nome, email, telefone, password } = req.body;

  if (!nome || !email || !password) {
    return res.status(400).json({ erro: 'Nome, email e password são obrigatórios.' });
  }

  try {
    // Verifica se já existe
    const existe = await db.query('SELECT id FROM clientes WHERE email = $1', [email]);
    if (existe.rows.length > 0) {
      return res.status(409).json({ erro: 'Este email já está registado.' });
    }

    const hash = await bcrypt.hash(password, 12);
    const resultado = await db.query(
      `INSERT INTO clientes (nome, email, telefone, password_hash)
       VALUES ($1, $2, $3, $4) RETURNING id, nome, email, telefone, foto_url`,
      [nome, email, telefone || null, hash]
    );

    const cliente = resultado.rows[0];
    req.login(cliente, (err) => {
      if (err) return res.status(500).json({ erro: 'Erro ao iniciar sessão.' });
      res.json({ sucesso: true, cliente });
    });

  } catch (err) {
    console.error('Erro no registo:', err);
    res.status(500).json({ erro: 'Erro interno. Tente novamente.' });
  }
});

// ─── LOGIN EMAIL/PASSWORD ────────────────────────────────────────────────────
router.post('/login', (req, res, next) => {
  passport.authenticate('local', (err, user, info) => {
    if (err) return res.status(500).json({ erro: 'Erro interno.' });
    if (!user) return res.status(401).json({ erro: info?.message || 'Credenciais inválidas.' });

    req.login(user, (err) => {
      if (err) return res.status(500).json({ erro: 'Erro ao iniciar sessão.' });
      res.json({ sucesso: true, cliente: user });
    });
  })(req, res, next);
});

// ─── LOGIN GOOGLE ────────────────────────────────────────────────────────────
router.get('/google', passport.authenticate('google', {
  scope: ['profile', 'email']
}));

router.get('/google/callback',
  passport.authenticate('google', { failureRedirect: '/login.html?erro=google' }),
  (req, res) => {
    res.redirect('/conta.html');
  }
);

// ─── LOGOUT ──────────────────────────────────────────────────────────────────
router.post('/logout', (req, res) => {
  req.logout((err) => {
    if (err) return res.status(500).json({ erro: 'Erro ao terminar sessão.' });
    res.json({ sucesso: true });
  });
});

// ─── SESSÃO ATUAL ────────────────────────────────────────────────────────────
router.get('/me', (req, res) => {
  if (!req.isAuthenticated()) return res.json({ autenticado: false });
  res.json({ autenticado: true, cliente: req.user });
});

module.exports = router;
