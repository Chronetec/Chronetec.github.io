-- Esquema do banco de dados da Chronetec (PostgreSQL).
-- Idempotente: pode ser executado várias vezes sem perder dados.

CREATE TABLE IF NOT EXISTS usuarios (
  id          SERIAL PRIMARY KEY,
  nome        VARCHAR(120) NOT NULL,
  email       VARCHAR(160) NOT NULL UNIQUE,
  rm          VARCHAR(20) UNIQUE,
  perfil      VARCHAR(20) NOT NULL CHECK (perfil IN ('Aluno', 'Professor', 'Funcionário')),
  senha_hash  VARCHAR(100) NOT NULL,
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS compromissos (
  id             SERIAL PRIMARY KEY,
  usuario_id     INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  titulo         VARCHAR(120) NOT NULL,
  tipo           VARCHAR(10) NOT NULL CHECK (tipo IN ('evento', 'tarefa', 'prova', 'prazo')),
  data           DATE NOT NULL,
  horario        TIME,
  descricao      VARCHAR(1000) NOT NULL DEFAULT '',
  institucional  BOOLEAN NOT NULL DEFAULT FALSE,
  criado_em      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_compromissos_usuario_data ON compromissos (usuario_id, data);
CREATE INDEX IF NOT EXISTS idx_compromissos_institucional_data ON compromissos (data) WHERE institucional;
