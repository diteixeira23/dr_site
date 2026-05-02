-- =============================================
-- DR Cabeleireiros e Estética - Schema
-- =============================================

-- CLIENTES
CREATE TABLE IF NOT EXISTS clientes (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  telefone VARCHAR(20),
  password_hash VARCHAR(255),           -- NULL se login Google
  google_id VARCHAR(255) UNIQUE,        -- NULL se login email
  foto_url VARCHAR(500),
  criado_em TIMESTAMP DEFAULT NOW(),
  atualizado_em TIMESTAMP DEFAULT NOW()
);

-- MARCAÇÕES
CREATE TABLE IF NOT EXISTS marcacoes (
  id SERIAL PRIMARY KEY,
  cliente_id INTEGER REFERENCES clientes(id) ON DELETE CASCADE,
  -- dados do cliente na altura da marcação (para histórico)
  nome_cliente VARCHAR(255) NOT NULL,
  email_cliente VARCHAR(255) NOT NULL,
  telefone_cliente VARCHAR(20),
  -- serviço
  servico VARCHAR(255) NOT NULL,
  data_preferencial DATE,
  hora_preferencial TIME,
  observacoes TEXT,
  -- estado
  estado VARCHAR(20) DEFAULT 'pendente' CHECK (estado IN ('pendente', 'confirmada', 'rejeitada', 'cancelada')),
  nota_admin TEXT,                      -- mensagem da tua mãe ao confirmar/rejeitar
  -- timestamps
  criado_em TIMESTAMP DEFAULT NOW(),
  atualizado_em TIMESTAMP DEFAULT NOW()
);

-- SESSÕES (para express-session)
CREATE TABLE IF NOT EXISTS session (
  sid VARCHAR NOT NULL COLLATE "default",
  sess JSON NOT NULL,
  expire TIMESTAMP(6) NOT NULL
)
WITH (OIDS=FALSE);

ALTER TABLE session ADD CONSTRAINT session_pkey PRIMARY KEY (sid) NOT DEFERRABLE INITIALLY IMMEDIATE;
CREATE INDEX IF NOT EXISTS IDX_session_expire ON session (expire);

-- Índices úteis
CREATE INDEX IF NOT EXISTS idx_marcacoes_cliente ON marcacoes(cliente_id);
CREATE INDEX IF NOT EXISTS idx_marcacoes_estado ON marcacoes(estado);
CREATE INDEX IF NOT EXISTS idx_marcacoes_data ON marcacoes(data_preferencial);
