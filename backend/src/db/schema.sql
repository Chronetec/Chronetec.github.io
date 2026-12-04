-- Esquema do banco de dados da Chronetec (PostgreSQL), versão 2.
-- Idempotente: pode ser executado várias vezes sem perder dados.
-- A troca da versão 1 para a 2 é feita em src/db/index.js.

-- Cursos técnicos oferecidos pela escola.
CREATE TABLE IF NOT EXISTS cursos (
  sigla  VARCHAR(5) PRIMARY KEY,
  nome   VARCHAR(80) NOT NULL
);

INSERT INTO cursos (sigla, nome) VALUES
  ('DS', 'Desenvolvimento de Sistemas'),
  ('ADM', 'Administração'),
  ('LOG', 'Logística'),
  ('ELO', 'Eletrônica'),
  ('ELT', 'Eletrotécnica'),
  ('MEC', 'Mecânica')
ON CONFLICT (sigla) DO NOTHING;

-- Turma = curso + período + série (1º, 2º ou 3º ano/módulo).
CREATE TABLE IF NOT EXISTS turmas (
  id       SERIAL PRIMARY KEY,
  curso    VARCHAR(5) NOT NULL REFERENCES cursos(sigla),
  periodo  VARCHAR(10) NOT NULL CHECK (periodo IN ('Integral', 'Tarde', 'Noturno')),
  serie    SMALLINT NOT NULL CHECK (serie BETWEEN 1 AND 3),
  UNIQUE (curso, periodo, serie)
);

INSERT INTO turmas (curso, periodo, serie)
SELECT c.sigla, p.periodo, s.serie
  FROM cursos c
 CROSS JOIN (VALUES ('Integral'), ('Tarde'), ('Noturno')) AS p(periodo)
 CROSS JOIN generate_series(1, 3) AS s(serie)
 ORDER BY c.sigla, p.periodo, s.serie
ON CONFLICT (curso, periodo, serie) DO NOTHING;

CREATE TABLE IF NOT EXISTS usuarios (
  id          SERIAL PRIMARY KEY,
  nome        VARCHAR(120) NOT NULL,
  email       VARCHAR(160) NOT NULL UNIQUE,
  rm          VARCHAR(20) UNIQUE,
  perfil      VARCHAR(12) NOT NULL CHECK (perfil IN ('Aluno', 'Professor', 'Coordenador', 'Secretaria', 'Admin')),
  turma_id    INTEGER REFERENCES turmas(id),
  ativo       BOOLEAN NOT NULL DEFAULT TRUE,
  senha_hash  VARCHAR(100) NOT NULL,
  criado_por  INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- Todo aluno pertence a uma turma; os demais perfis não.
  CHECK ((perfil = 'Aluno') = (turma_id IS NOT NULL))
);

-- Versão da sessão: muda quando a senha, o perfil ou o acesso da conta mudam,
-- e invalida os tokens emitidos antes da mudança.
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS sessao_versao INTEGER NOT NULL DEFAULT 0;

-- Existe no máximo uma conta Admin em todo o sistema.
CREATE UNIQUE INDEX IF NOT EXISTS idx_usuarios_admin_unico ON usuarios ((perfil)) WHERE perfil = 'Admin';

-- Turmas em que cada professor (ou coordenador que também dá aula) leciona.
CREATE TABLE IF NOT EXISTS professor_turmas (
  usuario_id  INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  turma_id    INTEGER NOT NULL REFERENCES turmas(id),
  PRIMARY KEY (usuario_id, turma_id)
);

-- Curso + período que cada coordenador coordena (pode ser mais de um).
CREATE TABLE IF NOT EXISTS coordenacoes (
  usuario_id  INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  curso       VARCHAR(5) NOT NULL REFERENCES cursos(sigla),
  periodo     VARCHAR(10) NOT NULL CHECK (periodo IN ('Integral', 'Tarde', 'Noturno')),
  PRIMARY KEY (usuario_id, curso, periodo)
);

CREATE TABLE IF NOT EXISTS compromissos (
  id              SERIAL PRIMARY KEY,
  autor_id        INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  escopo          VARCHAR(10) NOT NULL CHECK (escopo IN ('pessoal', 'turma', 'curso', 'escola')),
  curso           VARCHAR(5) REFERENCES cursos(sigla),
  periodo         VARCHAR(10) CHECK (periodo IN ('Integral', 'Tarde', 'Noturno')),
  titulo          VARCHAR(120) NOT NULL,
  tipo            VARCHAR(10) NOT NULL CHECK (tipo IN ('evento', 'tarefa', 'prova', 'prazo')),
  data            DATE NOT NULL,
  horario         TIME,
  descricao       VARCHAR(1000) NOT NULL DEFAULT '',
  criado_em       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_por  INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  -- Curso e período só existem (e são obrigatórios) no escopo "curso".
  CHECK ((escopo = 'curso') = (curso IS NOT NULL AND periodo IS NOT NULL)),
  CHECK (escopo = 'curso' OR (curso IS NULL AND periodo IS NULL))
);

-- Turmas que recebem um compromisso de escopo "turma".
CREATE TABLE IF NOT EXISTS compromisso_turmas (
  compromisso_id  INTEGER NOT NULL REFERENCES compromissos(id) ON DELETE CASCADE,
  turma_id        INTEGER NOT NULL REFERENCES turmas(id),
  PRIMARY KEY (compromisso_id, turma_id)
);

CREATE INDEX IF NOT EXISTS idx_compromissos_data ON compromissos (data);
CREATE INDEX IF NOT EXISTS idx_compromissos_autor ON compromissos (autor_id);
CREATE INDEX IF NOT EXISTS idx_compromisso_turmas_turma ON compromisso_turmas (turma_id);

-- Falhas de login recentes. Guardadas no banco para que o limite de tentativas
-- valha para todas as instâncias da função serverless.
CREATE TABLE IF NOT EXISTS tentativas_login (
  chave      VARCHAR(250) NOT NULL,
  criado_em  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tentativas_login ON tentativas_login (chave, criado_em);

CREATE TABLE IF NOT EXISTS schema_versao (
  versao        INTEGER PRIMARY KEY,
  aplicada_em   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO schema_versao (versao) VALUES (2) ON CONFLICT (versao) DO NOTHING;
