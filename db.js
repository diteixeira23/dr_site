const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

async function initDB() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS clientes (
        id SERIAL PRIMARY KEY,
        nome VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        telefone VARCHAR(20),
        password_hash VARCHAR(255),
        google_id VARCHAR(255),
        criado_em TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS marcacoes (
        id SERIAL PRIMARY KEY,
        cliente_id INTEGER REFERENCES clientes(id) ON DELETE SET NULL,
        nome VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        telefone VARCHAR(20) NOT NULL,
        servico VARCHAR(255) NOT NULL,
        data DATE,
        hora TIME,
        observacoes TEXT,
        estado VARCHAR(20) DEFAULT 'pendente',
        token_acao VARCHAR(255),
        criado_em TIMESTAMP DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_marcacoes_estado ON marcacoes(estado);
      CREATE INDEX IF NOT EXISTS idx_marcacoes_cliente ON marcacoes(cliente_id);
      CREATE INDEX IF NOT EXISTS idx_clientes_email ON clientes(email);
      CREATE INDEX IF NOT EXISTS idx_clientes_google ON clientes(google_id);
    `);
    console.log('Base de dados inicializada com sucesso.');
  } finally {
    client.release();
  }
}

module.exports = { pool, initDB };
