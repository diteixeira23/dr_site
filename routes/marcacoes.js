const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { emailMarcacaoRecebida, emailMarcacaoConfirmada, emailMarcacaoRejeitada } = require('../emails');

// ─── CRIAR MARCAÇÃO ──────────────────────────────────────────────────────────
// Funciona com ou sem login
router.post('/', async (req, res) => {
  const { nome, email, telefone, servico, data_preferencial, hora_preferencial, observacoes } = req.body;

  if (!servico || !email || !nome) {
    return res.status(400).json({ erro: 'Nome, email e serviço são obrigatórios.' });
  }

  try {
    // Se cliente autenticado, usa o ID dele; senão verifica se existe na BD
    let clienteId = null;

    if (req.isAuthenticated()) {
      clienteId = req.user.id;
    } else {
      const existe = await db.query('SELECT id FROM clientes WHERE email = $1', [email]);
      if (existe.rows.length > 0) clienteId = existe.rows[0].id;
    }

    const resultado = await db.query(
      `INSERT INTO marcacoes 
        (cliente_id, nome_cliente, email_cliente, telefone_cliente, servico, data_preferencial, hora_preferencial, observacoes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [clienteId, nome, email, telefone || null, servico,
       data_preferencial || null, hora_preferencial || null, observacoes || null]
    );

    const marcacao = resultado.rows[0];

    // Envia email de confirmação de receção
    try {
      await emailMarcacaoRecebida({ nome, email }, marcacao);
    } catch (emailErr) {
      console.error('Erro ao enviar email:', emailErr);
      // Não falha o pedido por causa do email
    }

    res.json({ sucesso: true, marcacao });

  } catch (err) {
    console.error('Erro ao criar marcação:', err);
    res.status(500).json({ erro: 'Erro ao criar marcação. Tente novamente.' });
  }
});

// ─── HISTÓRICO DO CLIENTE ────────────────────────────────────────────────────
router.get('/minhas', requireAuth, async (req, res) => {
  try {
    const resultado = await db.query(
      `SELECT * FROM marcacoes 
       WHERE cliente_id = $1 
       ORDER BY criado_em DESC`,
      [req.user.id]
    );
    res.json(resultado.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao obter marcações.' });
  }
});

// ─── ADMIN: LISTAR TODAS ─────────────────────────────────────────────────────
router.get('/admin', requireAdmin, async (req, res) => {
  const { estado, pagina = 1 } = req.query;
  const limite = 20;
  const offset = (pagina - 1) * limite;

  try {
    let query = `SELECT * FROM marcacoes`;
    const params = [];

    if (estado && estado !== 'todas') {
      params.push(estado);
      query += ` WHERE estado = $${params.length}`;
    }

    query += ` ORDER BY criado_em DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limite, offset);

    const resultado = await db.query(query, params);

    // Total para paginação
    const total = await db.query(
      estado && estado !== 'todas'
        ? 'SELECT COUNT(*) FROM marcacoes WHERE estado = $1'
        : 'SELECT COUNT(*) FROM marcacoes',
      estado && estado !== 'todas' ? [estado] : []
    );

    res.json({
      marcacoes: resultado.rows,
      total: parseInt(total.rows[0].count),
      pagina: parseInt(pagina),
      totalPaginas: Math.ceil(total.rows[0].count / limite)
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao listar marcações.' });
  }
});

// ─── ADMIN: CONFIRMAR ────────────────────────────────────────────────────────
router.post('/admin/:id/confirmar', requireAdmin, async (req, res) => {
  const { nota } = req.body;

  try {
    const resultado = await db.query(
      `UPDATE marcacoes 
       SET estado = 'confirmada', nota_admin = $1, atualizado_em = NOW()
       WHERE id = $2 RETURNING *`,
      [nota || null, req.params.id]
    );

    if (resultado.rows.length === 0) {
      return res.status(404).json({ erro: 'Marcação não encontrada.' });
    }

    const marcacao = resultado.rows[0];

    try {
      await emailMarcacaoConfirmada(
        { nome: marcacao.nome_cliente, email: marcacao.email_cliente },
        marcacao
      );
    } catch (emailErr) {
      console.error('Erro ao enviar email:', emailErr);
    }

    res.json({ sucesso: true, marcacao });

  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao confirmar marcação.' });
  }
});

// ─── ADMIN: REJEITAR ─────────────────────────────────────────────────────────
router.post('/admin/:id/rejeitar', requireAdmin, async (req, res) => {
  const { nota } = req.body;

  try {
    const resultado = await db.query(
      `UPDATE marcacoes 
       SET estado = 'rejeitada', nota_admin = $1, atualizado_em = NOW()
       WHERE id = $2 RETURNING *`,
      [nota || null, req.params.id]
    );

    if (resultado.rows.length === 0) {
      return res.status(404).json({ erro: 'Marcação não encontrada.' });
    }

    const marcacao = resultado.rows[0];

    try {
      await emailMarcacaoRejeitada(
        { nome: marcacao.nome_cliente, email: marcacao.email_cliente },
        marcacao
      );
    } catch (emailErr) {
      console.error('Erro ao enviar email:', emailErr);
    }

    res.json({ sucesso: true, marcacao });

  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao rejeitar marcação.' });
  }
});

// ─── ADMIN: ESTATÍSTICAS ─────────────────────────────────────────────────────
router.get('/admin/stats', requireAdmin, async (req, res) => {
  try {
    const stats = await db.query(`
      SELECT 
        COUNT(*) FILTER (WHERE estado = 'pendente') as pendentes,
        COUNT(*) FILTER (WHERE estado = 'confirmada') as confirmadas,
        COUNT(*) FILTER (WHERE estado = 'rejeitada') as rejeitadas,
        COUNT(*) as total,
        COUNT(DISTINCT cliente_id) as clientes_unicos
      FROM marcacoes
    `);

    const recentes = await db.query(`
      SELECT * FROM marcacoes 
      WHERE estado = 'pendente'
      ORDER BY criado_em DESC 
      LIMIT 5
    `);

    res.json({ stats: stats.rows[0], recentes: recentes.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao obter estatísticas.' });
  }
});

module.exports = router;
