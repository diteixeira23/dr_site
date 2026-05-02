require('dotenv').config();
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const session = require('express-session');
const cors = require('cors');
const path = require('path');
const { pool, initDB } = require('./db');
const emails = require('./emails');

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false
}));
app.use(passport.initialize());
app.use(passport.session());

// ─── PASSPORT GOOGLE OAUTH ───────────────────────────────────────────────────

passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: process.env.GOOGLE_CALLBACK_URL
}, async (accessToken, refreshToken, profile, done) => {
  try {
    const email = profile.emails[0].value;
    const nome = profile.displayName;

    let result = await pool.query('SELECT * FROM clientes WHERE google_id = $1 OR email = $2', [profile.id, email]);

    if (result.rows.length === 0) {
      result = await pool.query(
        'INSERT INTO clientes (nome, email, google_id) VALUES ($1, $2, $3) RETURNING *',
        [nome, email, profile.id]
      );
      await emails.emailNovaContaCriada(result.rows[0]).catch(console.error);
    } else if (!result.rows[0].google_id) {
      await pool.query('UPDATE clientes SET google_id = $1 WHERE email = $2', [profile.id, email]);
    }

    return done(null, result.rows[0]);
  } catch (err) {
    return done(err);
  }
}));

passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser(async (id, done) => {
  try {
    const result = await pool.query('SELECT * FROM clientes WHERE id = $1', [id]);
    done(null, result.rows[0]);
  } catch (err) {
    done(err);
  }
});

// ─── MIDDLEWARE AUTH ──────────────────────────────────────────────────────────

function authMiddleware(req, res, next) {
  const header = req.headers['authorization'];
  if (!header) return res.status(401).json({ erro: 'Token em falta' });
  const token = header.split(' ')[1];
  try {
    req.cliente = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ erro: 'Token inválido' });
  }
}

function adminMiddleware(req, res, next) {
  const header = req.headers['authorization'];
  if (!header) return res.status(401).json({ erro: 'Não autorizado' });
  const token = header.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded.isAdmin) return res.status(403).json({ erro: 'Acesso negado' });
    req.admin = decoded;
    next();
  } catch {
    res.status(401).json({ erro: 'Token inválido' });
  }
}

// ─── AUTH CLIENTES ────────────────────────────────────────────────────────────

// Registo
app.post('/auth/registo', async (req, res) => {
  const { nome, email, telefone, password } = req.body;
  if (!nome || !email || !password) return res.status(400).json({ erro: 'Campos obrigatórios em falta' });

  try {
    const existe = await pool.query('SELECT id FROM clientes WHERE email = $1', [email]);
    if (existe.rows.length > 0) return res.status(400).json({ erro: 'Email já registado' });

    const hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'INSERT INTO clientes (nome, email, telefone, password_hash) VALUES ($1, $2, $3, $4) RETURNING id, nome, email, telefone',
      [nome, email, telefone, hash]
    );

    const cliente = result.rows[0];
    await emails.emailNovaContaCriada(cliente).catch(console.error);

    const token = jwt.sign({ id: cliente.id, email: cliente.email }, process.env.JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, cliente });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao criar conta' });
  }
});

// Login
app.post('/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ erro: 'Email e password obrigatórios' });

  try {
    const result = await pool.query('SELECT * FROM clientes WHERE email = $1', [email]);
    if (result.rows.length === 0) return res.status(401).json({ erro: 'Credenciais inválidas' });

    const cliente = result.rows[0];
    if (!cliente.password_hash) return res.status(401).json({ erro: 'Conta criada com Google. Use "Entrar com Google".' });

    const valido = await bcrypt.compare(password, cliente.password_hash);
    if (!valido) return res.status(401).json({ erro: 'Credenciais inválidas' });

    const token = jwt.sign({ id: cliente.id, email: cliente.email }, process.env.JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, cliente: { id: cliente.id, nome: cliente.nome, email: cliente.email, telefone: cliente.telefone } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao fazer login' });
  }
});

// Google OAuth
app.get('/auth/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

app.get('/auth/google/callback',
  passport.authenticate('google', { failureRedirect: '/login.html?erro=google' }),
  (req, res) => {
    const token = jwt.sign({ id: req.user.id, email: req.user.email }, process.env.JWT_SECRET, { expiresIn: '30d' });
    res.redirect(`/minha-conta.html?token=${token}`);
  }
);

// Admin login
app.post('/auth/admin', (req, res) => {
  const { email, password } = req.body;
  if (email === process.env.ADMIN_EMAIL && password === process.env.ADMIN_PASSWORD) {
    const token = jwt.sign({ isAdmin: true, email }, process.env.JWT_SECRET, { expiresIn: '12h' });
    res.json({ token });
  } else {
    res.status(401).json({ erro: 'Credenciais de admin inválidas' });
  }
});

// ─── MARCAÇÕES ────────────────────────────────────────────────────────────────

// Submeter marcação (público ou autenticado)
app.post('/api/marcacoes', async (req, res) => {
  const { nome, email, telefone, servico, data, hora, observacoes } = req.body;
  if (!nome || !email || !telefone || !servico) return res.status(400).json({ erro: 'Campos obrigatórios em falta' });

  try {
    // Ver se o cliente tem conta
    let clienteId = null;
    const clienteResult = await pool.query('SELECT id FROM clientes WHERE email = $1', [email]);
    if (clienteResult.rows.length > 0) clienteId = clienteResult.rows[0].id;

    const token = crypto.randomBytes(32).toString('hex');

    const result = await pool.query(
      `INSERT INTO marcacoes (cliente_id, nome, email, telefone, servico, data, hora, observacoes, token_acao)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [clienteId, nome, email, telefone, servico, data || null, hora || null, observacoes || null, token]
    );

    const marcacao = result.rows[0];

    // Email para o cliente
    await emails.emailMarcacaoRecebida(marcacao).catch(console.error);
    // Email para o admin
    await emails.emailNovaAdminMarcacao(marcacao).catch(console.error);

    res.json({ sucesso: true, id: marcacao.id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao guardar marcação' });
  }
});

// Histórico do cliente autenticado
app.get('/api/minhas-marcacoes', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM marcacoes WHERE cliente_id = $1 ORDER BY criado_em DESC',
      [req.cliente.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ erro: 'Erro ao carregar marcações' });
  }
});

// Perfil do cliente autenticado
app.get('/api/perfil', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, nome, email, telefone, criado_em FROM clientes WHERE id = $1',
      [req.cliente.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ erro: 'Erro ao carregar perfil' });
  }
});

// ─── AÇÃO VIA EMAIL (confirmar/rejeitar por link) ─────────────────────────────

app.get('/acao-email', async (req, res) => {
  const { token, acao } = req.query;
  if (!token || !['confirmar', 'rejeitar'].includes(acao)) {
    return res.send('<h2>Link inválido.</h2>');
  }

  try {
    const result = await pool.query('SELECT * FROM marcacoes WHERE token_acao = $1', [token]);
    if (result.rows.length === 0) return res.send('<h2>Marcação não encontrada ou link já utilizado.</h2>');

    const marcacao = result.rows[0];
    if (marcacao.estado !== 'pendente') {
      return res.send(`<h2>Esta marcação já foi ${marcacao.estado}.</h2>`);
    }

    const novoEstado = acao === 'confirmar' ? 'confirmada' : 'rejeitada';
    await pool.query('UPDATE marcacoes SET estado = $1, token_acao = NULL WHERE id = $2', [novoEstado, marcacao.id]);

    if (acao === 'confirmar') {
      await emails.emailMarcacaoConfirmada(marcacao).catch(console.error);
    } else {
      await emails.emailMarcacaoRejeitada(marcacao, '').catch(console.error);
    }

    res.send(`
      <!DOCTYPE html><html lang="pt"><head><meta charset="UTF-8">
      <style>body{font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#f5f5f5;}
      .box{background:#fff;padding:40px;border-radius:12px;text-align:center;max-width:400px;}
      h2{color:${acao === 'confirmar' ? '#28a745' : '#dc3545'};}a{color:#DAA520;}</style></head>
      <body><div class="box">
        <div style="font-size:48px;">${acao === 'confirmar' ? '✅' : '❌'}</div>
        <h2>Marcação ${novoEstado}!</h2>
        <p>O cliente <strong>${marcacao.nome}</strong> foi notificado por email.</p>
        <p><a href="/admin.html">Ir para o painel</a></p>
      </div></body></html>
    `);
  } catch (err) {
    console.error(err);
    res.status(500).send('<h2>Erro ao processar ação.</h2>');
  }
});

// ─── ADMIN API ────────────────────────────────────────────────────────────────

// Listar todas as marcações
app.get('/api/admin/marcacoes', adminMiddleware, async (req, res) => {
  try {
    const { estado } = req.query;
    let query = 'SELECT * FROM marcacoes';
    const params = [];
    if (estado) {
      query += ' WHERE estado = $1';
      params.push(estado);
    }
    query += ' ORDER BY criado_em DESC';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ erro: 'Erro ao carregar marcações' });
  }
});

// Confirmar marcação
app.post('/api/admin/marcacoes/:id/confirmar', adminMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      'UPDATE marcacoes SET estado = $1, token_acao = NULL WHERE id = $2 RETURNING *',
      ['confirmada', req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ erro: 'Marcação não encontrada' });
    await emails.emailMarcacaoConfirmada(result.rows[0]).catch(console.error);
    res.json({ sucesso: true });
  } catch (err) {
    res.status(500).json({ erro: 'Erro ao confirmar' });
  }
});

// Rejeitar marcação
app.post('/api/admin/marcacoes/:id/rejeitar', adminMiddleware, async (req, res) => {
  const { motivo } = req.body;
  try {
    const result = await pool.query(
      'UPDATE marcacoes SET estado = $1, token_acao = NULL WHERE id = $2 RETURNING *',
      ['rejeitada', req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ erro: 'Marcação não encontrada' });
    await emails.emailMarcacaoRejeitada(result.rows[0], motivo || '').catch(console.error);
    res.json({ sucesso: true });
  } catch (err) {
    res.status(500).json({ erro: 'Erro ao rejeitar' });
  }
});

// Listar clientes
app.get('/api/admin/clientes', adminMiddleware, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT c.id, c.nome, c.email, c.telefone, c.criado_em,
             COUNT(m.id) as total_marcacoes
      FROM clientes c
      LEFT JOIN marcacoes m ON m.cliente_id = c.id
      GROUP BY c.id ORDER BY c.criado_em DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ erro: 'Erro ao carregar clientes' });
  }
});

// ─── START ────────────────────────────────────────────────────────────────────

const PORT = process.env.PORT || 3000;

initDB().then(() => {
  app.listen(PORT, () => console.log(`Servidor a correr na porta ${PORT}`));
}).catch(err => {
  console.error('Erro ao inicializar a base de dados:', err);
  process.exit(1);
});
