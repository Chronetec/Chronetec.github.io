# Chronetec

<p align="center">
  <img src="./frontend/public/chronetec-logo.svg" alt="Logotipo Chronetec" width="260" />
</p>

<p align="center">
  <strong>Sua rotina escolar, mais leve.</strong><br>
  Plataforma acadêmica de unificação e acompanhamento de cronogramas escolares, concebida para a <strong>Etec Bento Quirino</strong>.
</p>

<p align="center">
  <a href="https://chronetec.github.io/"><strong>Acessar a aplicação »</strong></a>
  &nbsp;·&nbsp;
  <a href="https://chronetec-github-io.vercel.app/api"><strong>API »</strong></a>
</p>

---

## Sumário

1. [Nome do projeto](#1-nome-do-projeto)
2. [Integrantes](#2-integrantes)
3. [Descrição do projeto](#3-descrição-do-projeto)
4. [Objetivos](#4-objetivos)
5. [Metodologia](#5-metodologia)
6. [Tecnologias utilizadas](#6-tecnologias-utilizadas)
7. [Aplicação online e ambiente de implementação](#7-aplicação-online-e-ambiente-de-implementação)
8. [Arquitetura e estrutura do repositório](#8-arquitetura-e-estrutura-do-repositório)
9. [Banco de dados](#9-banco-de-dados)
10. [API REST](#10-api-rest)
11. [Como executar localmente](#11-como-executar-localmente)
12. [Como publicar (deploy)](#12-como-publicar-deploy)
13. [Identidade visual](#13-identidade-visual)
14. [Acessibilidade e responsividade](#14-acessibilidade-e-responsividade)
15. [Limitações conhecidas e melhorias futuras](#15-limitações-conhecidas-e-melhorias-futuras)
16. [Contato](#16-contato)

---

## 1. Nome do projeto

**Chronetec**: calendário acadêmico unificado da Etec Bento Quirino.

---

## 2. Integrantes

| Nome completo | RM | Função principal |
| :--- | :--- | :--- |
| **Murilo Monteiro Zanetti** | 20240330 | Desenvolvimento full-stack: frontend e design system, backend (API REST), modelagem e persistência dos dados, identidade visual e pipeline de publicação. |
| **Felipe Torres Gonzalez** | 20240304 | Desenvolvimento frontend: construção das telas em React, componentização, responsividade, usabilidade e acessibilidade. |

---

## 3. Descrição do projeto

A **Chronetec** é uma aplicação web desenvolvida no Projeto Integrador para a **Etec Bento Quirino**. Ela reúne em um único calendário todos os compromissos do ano letivo: avaliações, entregas de trabalhos, prazos, feiras tecnológicas e eventos da escola.

### O problema identificado na Etec Bento Quirino

Estudantes do ensino médio e técnico convivem com muitas disciplinas e prazos simultâneos. Hoje as datas de provas e entregas ficam espalhadas em murais físicos, fotos da lousa e grupos de mensagens. Isso causa:

- esquecimento de prazos de entrega e relatórios;
- acúmulo de avaliações no mesmo dia, marcadas por professores diferentes, e provas marcadas em dias de palestras e eventos;
- dificuldade da coordenação e da secretaria para enxergar o calendário do bimestre como um todo.

### A solução

A Chronetec oferece um painel digital centralizado, acessível no computador ou no celular, em que:

- o **aluno** cria a própria conta escolhendo curso, período e série, e passa a ver automaticamente os compromissos da sua turma, do seu curso e da escola;
- **professores** publicam provas, tarefas e prazos apenas para as turmas que lecionam;
- a **coordenação** de cada curso e período acompanha e gerencia tudo o que é publicado para as suas turmas;
- a **secretaria** divulga os eventos de toda a escola (feiras, conselhos de classe, festas);
- qualquer pessoa pode anotar **compromissos pessoais**, que só ela vê;
- ao marcar uma prova ou um evento, o sistema **avisa se as mesmas turmas já têm outro compromisso naquele dia** (por exemplo, uma prova marcada no dia de uma palestra), atacando diretamente o problema que motivou o projeto;
- os compromissos aparecem em duas visões: o **calendário anual** (um mês por vez no celular) e a **agenda**, uma lista separada por dia com tudo o que acontece em cada data;
- a interface tem **modo claro e modo escuro**, que segue o tema do sistema na primeira visita;
- os compromissos são identificados por cores (prova, tarefa, prazo e evento) e os dados ficam em um **banco de dados PostgreSQL** na nuvem, com senhas criptografadas.

### Público-alvo

| Perfil | Necessidades atendidas |
| :--- | :--- |
| **Estudantes do ensino médio e técnico** | Organização pessoal dos prazos, menos ansiedade antes das provas e consulta rápida pelo celular. |
| **Professores e coordenadores** | Publicação oficial de datas para todos e visão do volume de avaliações antes de marcar novas entregas. |
| **Gestão escolar e secretaria** | Divulgação de marcos institucionais, feiras e conselhos de classe. |

### Perfis de acesso e permissões

A escola tem seis cursos técnicos (**DS**, **ADM**, **LOG**, **ELO**, **ELT** e **MEC**) em três períodos (**Integral**, **Tarde** e **Noturno**), cada um com 1ª, 2ª e 3ª série (ano no Integral, módulo nos demais). Isso dá **54 turmas**, já cadastradas no banco. Cada compromisso tem um **alcance**: pessoal, uma ou mais turmas, um curso em um período, ou a escola toda.

| Perfil | Como a conta é criada | O que vê | O que publica | O que pode editar e excluir |
| :--- | :--- | :--- | :--- | :--- |
| **Aluno** | Ele mesmo, na tela de cadastro (escolhe curso, período e série). | Sua turma, seu curso no seu período, a escola e os próprios compromissos pessoais. | Somente compromissos pessoais. | Somente os próprios. |
| **Professor** | Pela coordenação ou pelo Admin, que definem as turmas que leciona. | As turmas que leciona, os cursos dessas turmas, a escola e os próprios pessoais. | Pessoais e para as turmas que leciona. | Somente o que ele mesmo criou (nunca itens da coordenação ou da secretaria). |
| **Coordenador** | Pelo Admin, que define os cursos e períodos coordenados (ex.: DS Noturno). Cada curso e período pode ter um coordenador diferente. | Tudo dos cursos e períodos que coordena, a escola e os próprios pessoais. | Pessoais, para as turmas e para o curso e período que coordena. | Tudo o que for das suas turmas e cursos, de qualquer autor. Eventos da escola ficam só para leitura. Também cria professores, define as turmas deles e redefine a senha de professores e alunos dos seus cursos. |
| **Secretaria** | Pelo Admin. | Todos os compromissos institucionais da escola. | Pessoais e eventos para **toda a escola**. | Os eventos da escola e o que ela mesma criou. |
| **Admin** | Conta única, criada pela própria API a partir das variáveis de ambiente `ADMIN_*`. | Todos os compromissos institucionais. | Qualquer alcance. | Todos os compromissos institucionais; gerencia todas as contas (cria, edita, redefine senha, desativa). |

Compromissos pessoais são sempre privados: nem a coordenação nem o Admin os veem. A **Secretaria** foi criada como perfil próprio para que os eventos gerais da escola tenham um responsável sem dar a ninguém poder sobre os cursos; o **Admin** fica reservado à administração do sistema.

As regras ficam no backend ([`backend/src/permissoes.js`](./backend/src/permissoes.js)): a consulta ao banco já filtra o que cada pessoa pode ver, e a API devolve em cada compromisso o campo `canEdit`, que o frontend usa para mostrar ou esconder os botões de edição.

---

## 4. Objetivos

**Objetivo geral:** centralizar o calendário acadêmico da Etec Bento Quirino em uma aplicação web acessível, para que nenhum prazo ou avaliação seja esquecido.

**Objetivos específicos e resultados esperados:**

1. Permitir cadastro e login seguros, com senha criptografada e acesso por e-mail ou RM.
2. Oferecer um calendário anual (e mensal em telas pequenas) com os compromissos destacados por categoria: **prova**, **tarefa**, **prazo** e **evento**.
3. Permitir que professores, coordenação e secretaria publiquem compromissos institucionais direcionados (turma, curso e período, ou escola), cada perfil com permissões próprias.
4. Guardar os dados em um banco de dados na nuvem, para que fiquem disponíveis em qualquer dispositivo.
5. Garantir uma interface responsiva e acessível (contraste AA, navegação por teclado, HTML semântico).
6. Disponibilizar a aplicação online, com publicação automatizada a cada atualização do repositório.

---

## 5. Metodologia

O desenvolvimento foi incremental, em etapas curtas, com versionamento no GitHub e commits convencionais em português.

| Etapa | Procedimentos |
| :--- | :--- |
| **1. Levantamento de necessidades** | A necessidade partiu da própria escola: a comunicação de datas é um ponto fraco da Etec Bento Quirino, e é comum, por exemplo, provas serem marcadas no mesmo dia de palestras por falta de um lugar único com o calendário de todos. Em conversa com a coordenação do curso, ouvimos que uma plataforma que centralizasse as datas e os eventos de cada pessoa seria muito útil para os coordenadores e para todo o ambiente escolar. A partir disso definimos o problema, o público-alvo e, em seguida, as regras de negócio (perfis e permissões), a identidade visual e as demais etapas. |
| **2. Identidade visual e prototipação** | Criação do nome, do logotipo, da paleta de cores e da tipografia; esboço das telas (landing page, login, cadastro, calendário e perfil). |
| **3. Frontend** | Implementação das telas em React com Vite, componentização, design system com variáveis CSS, responsividade (de 320 px a 1920 px) e acessibilidade. Primeira publicação no GitHub Pages. |
| **4. Modelagem do banco de dados** | Definição das entidades (cursos, turmas, usuários, vínculos de professores e coordenadores, compromissos e seus alcances), relacionamentos e restrições (unicidade de e-mail e RM, perfis e categorias válidos, um único Admin). |
| **5. Backend (API REST)** | Implementação da API em Node.js com Express: autenticação com JWT, criptografia de senhas com bcrypt, validação dos dados com Zod, tratamento de erros e regras de visibilidade e edição para os cinco perfis (Aluno, Professor, Coordenador, Secretaria e Admin). |
| **6. Integração** | Substituição do armazenamento local (`localStorage`) pelas chamadas à API; rotas protegidas; escolha do alcance ao publicar; filtro por turma; tela de gestão de usuários; mensagens de erro e estados de carregamento. |
| **7. Testes** | 50 testes automatizados da API (`node:test` + Supertest) cobrindo as permissões de cada perfil, a autenticação, entradas maliciosas e a migração do banco, executados com PGlite e também contra PostgreSQL real; teste manual de ponta a ponta no navegador com uma conta de cada perfil, no computador e no celular, nos modos claro e escuro. |
| **8. QA e teste de segurança** | Revisão de usabilidade e acessibilidade (tamanho das fontes, contraste, modo escuro, página 404, navegação após o logout) e um teste de intrusão básico da API: injeção de SQL, acesso a dados de outros usuários (IDOR), escalada de privilégio, tokens adulterados, força bruta no login, CORS, cabeçalhos de segurança e entradas fora do esperado. As falhas encontradas foram corrigidas e viraram testes automatizados. |
| **9. Publicação** | Frontend no GitHub Pages e API na Vercel, com banco PostgreSQL no Neon; integração contínua com GitHub Actions. |

---

## 6. Tecnologias utilizadas

### 6.1 Banco de dados

| Tecnologia | Descrição e uso no projeto |
| :--- | :--- |
| **PostgreSQL** | Banco de dados **relacional** (SQL) de código aberto. Guarda cursos, turmas, usuários, vínculos e compromissos em tabelas relacionadas por chaves estrangeiras, com restrições de integridade (`UNIQUE`, `CHECK`, `ON DELETE CASCADE`) e índices para as consultas por data e por turma. |
| **Neon** | Serviço de PostgreSQL gerenciado e *serverless* na nuvem (plano gratuito), usado em produção. Integra-se diretamente à Vercel. |
| **PGlite** | PostgreSQL compilado para WebAssembly que roda dentro do Node.js. Usado no desenvolvimento local e nos testes automatizados, sem precisar instalar um servidor de banco. |

### 6.2 Ferramentas e recursos de Inteligência Artificial (IA)

| Ferramenta | Como foi empregada |
| :--- | :--- |
| **Claude Code (Anthropic)** | Assistente de programação com IA usado principalmente no desenvolvimento do backend: apoio na reorganização do repositório em `frontend/` e `backend/`, na escrita da API REST, da modelagem do banco, dos testes automatizados, na integração do frontend com a API e na documentação. Todo o código gerado foi revisado, testado e validado pela equipe. |

### 6.3 Demais tecnologias

| Camada | Tecnologia | Finalidade |
| :--- | :--- | :--- |
| Frontend | **React 19** | Componentização da interface e gerenciamento de estado. |
| Frontend | **Vite 8** | Servidor de desenvolvimento e empacotamento de produção. |
| Frontend | **React Router 7** | Roteamento da SPA e rotas protegidas por login. |
| Frontend | **CSS3** (variáveis, Flexbox, Grid) | Design system próprio, sem bibliotecas de UI. |
| Backend | **Node.js 22** | Ambiente de execução JavaScript no servidor. |
| Backend | **Express 5** | Framework da API REST. |
| Backend | **pg** (node-postgres) | Driver de conexão com o PostgreSQL. |
| Backend | **bcryptjs** | Criptografia (hash) das senhas. |
| Backend | **jsonwebtoken** (JWT) | Autenticação sem estado por token. |
| Backend | **Zod** | Validação dos dados recebidos pela API. |
| Backend | **Helmet**, **CORS**, **express-rate-limit** | Cabeçalhos de segurança, controle de origens e limite de tentativas de login. |
| Testes | **node:test** + **Supertest** | Testes de integração da API. |
| Qualidade | **ESLint** | Padronização do código do frontend. |
| DevOps | **Git**, **GitHub**, **GitHub Actions** | Versionamento, testes e publicação automatizados. |

---

## 7. Aplicação online e ambiente de implementação

### 7.1 Links de acesso

| Item | Endereço |
| :--- | :--- |
| **Aplicação (frontend)** | [https://chronetec.github.io/](https://chronetec.github.io/) |
| **API (backend)** | [https://chronetec-github-io.vercel.app/api](https://chronetec-github-io.vercel.app/api) |
| **Verificação de funcionamento da API e do banco** | [https://chronetec-github-io.vercel.app/api/health](https://chronetec-github-io.vercel.app/api/health) |
| **Repositório** | [https://github.com/Chronetec/Chronetec.github.io](https://github.com/Chronetec/Chronetec.github.io) |

**Como avaliar:** qualquer pessoa pode clicar em **Criar conta** e se cadastrar como aluno. Para ver os demais perfis, há contas de demonstração (a senha é entregue à parte, junto com o projeto):

| Perfil | E-mail de acesso | O que observar |
| :--- | :--- | :--- |
| Aluno (1º DS Noturno) | `aluno.demo@chronetec.app` | Vê a prova e a entrega da turma, o TCC do curso e os eventos da escola; só publica compromissos pessoais. |
| Professor (1º e 2º DS Noturno, 1º ADM Integral) | `professor.demo@chronetec.app` | Publica para as suas turmas; o TCC da coordenação aparece como "Somente leitura". |
| Coordenador (DS Noturno) | `coordenador.demo@chronetec.app` | Edita qualquer item das turmas de DS Noturno e, em **Gestão**, cria professores e define as turmas deles. |
| Secretaria | `secretaria.demo@chronetec.app` | Publica e edita eventos para toda a escola. |

As contas são criadas pelo script `npm run seed:demo` (ver a seção 11).

### 7.2 Plataformas de hospedagem (deploy)

| Parte | Plataforma | Como é publicada |
| :--- | :--- | :--- |
| Frontend (React) | **GitHub Pages** | Workflow `.github/workflows/deploy-pages.yml`: a cada *push* na `main` que altera `frontend/`, o GitHub Actions instala as dependências, roda o ESLint, gera o build e publica a pasta `frontend/dist`. |
| Backend (API) | **Vercel** | Projeto Vercel com *Root Directory* `backend/`, conectado ao repositório. A cada *push* a Vercel publica a API como **função serverless** Node.js (`backend/api/index.js`). |
| Banco de dados | **Neon** (PostgreSQL) | Banco criado pela integração Neon da Vercel, que injeta a variável `DATABASE_URL` no projeto. As tabelas são criadas automaticamente pela API na primeira execução (`backend/src/db/schema.sql`). |

### 7.3 Tecnologias e linguagens da implementação

- **JavaScript (ES2022+)** no frontend (React/JSX) e no backend (Node.js, módulos ES);
- **SQL** (PostgreSQL) para o esquema e as consultas;
- **HTML5** e **CSS3** na interface;
- **YAML** nos workflows do GitHub Actions e **JSON** nas configurações da Vercel.

### 7.4 Ambiente de execução e infraestrutura

```
 Navegador (computador ou celular)
        │  HTTPS
        ▼
 GitHub Pages ── arquivos estáticos da SPA React (HTML, CSS, JS)
        │
        │  fetch() HTTPS + JSON  ·  cabeçalho Authorization: Bearer <JWT>
        ▼
 Vercel ── função serverless Node.js 22 executando o app Express (/api/*)
        │
        │  conexão TLS (driver pg)
        ▼
 Neon ── PostgreSQL gerenciado na nuvem (turmas, usuários, vínculos e compromissos)
```

- **Frontend:** site estático servido pela CDN do GitHub Pages; o roteamento das páginas é feito no navegador (SPA), com `public/404.html` resolvendo links diretos como `/login`.
- **Backend:** função serverless da Vercel (runtime Node.js 22). Não há servidor ligado o tempo todo: a função sobe sob demanda e escala automaticamente. A mesma aplicação Express roda localmente com `npm run dev`.
- **Banco:** PostgreSQL serverless do Neon (plano gratuito), acessado com TLS.
- **Segurança:**
  - senhas guardadas apenas como hash bcrypt, com no mínimo 8 caracteres;
  - autenticação por token JWT (HS256) com validade de 7 dias; trocar ou redefinir a senha, mudar o perfil ou desativar a conta encerra na hora as sessões abertas (versão da sessão gravada no banco);
  - limite de tentativas de login guardado no banco (8 erros em 15 minutos por conta e IP), que vale para todas as instâncias da Vercel, além de um limite geral por IP;
  - o login leva o mesmo tempo para contas que existem e que não existem, para não revelar quem está cadastrado;
  - CORS restrito ao domínio do frontend, cabeçalhos de segurança com Helmet e validação de todas as entradas com Zod (incluindo limites de tamanho e de valores numéricos);
  - no frontend: política de segurança de conteúdo (CSP) no site publicado, rotas protegidas que conferem a validade do token, página 404 e redirecionamento de quem já está logado para fora das telas de login e cadastro.

### 7.5 Serviços externos e integrações necessários

| Serviço | Para que é necessário |
| :--- | :--- |
| **GitHub** (repositório, Actions e Pages) | Versionamento, testes automáticos do backend e hospedagem do frontend. |
| **Vercel** | Hospedagem da API. |
| **Neon** | Banco de dados PostgreSQL em produção. |
| **Google Fonts** | Fontes Manrope e DM Sans da interface. |

### 7.6 Variáveis de ambiente

| Variável | Onde | Descrição |
| :--- | :--- | :--- |
| `DATABASE_URL` | Vercel (backend) | Endereço de conexão do PostgreSQL (preenchida pela integração Neon). |
| `JWT_SECRET` | Vercel (backend) | Segredo para assinar os tokens de login. Obrigatória em produção. |
| `CORS_ORIGIN` | Vercel (backend) | Origens permitidas, separadas por vírgula. Ex.: `https://chronetec.github.io`. |
| `JWT_EXPIRES_IN` | Vercel (backend, opcional) | Validade do token (padrão `7d`). |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NOME` | Vercel (backend) | Dados da conta Admin única, criada automaticamente se ainda não existir. Senha com pelo menos 10 caracteres. Nunca ficam no repositório. |
| `VITE_API_URL` | `frontend/.env.production` | Endereço público da API usado no build do frontend. |

---

## 8. Arquitetura e estrutura do repositório

O repositório é dividido em duas aplicações independentes: o **frontend** (SPA React) e o **backend** (API REST), que se comunicam por HTTP/JSON.

```
Chronetec.github.io/
├── frontend/                       # Aplicação React (interface)
│   ├── index.html                  # Documento raiz da SPA
│   ├── vite.config.js              # Configuração do Vite
│   ├── .env.production             # VITE_API_URL usado no build publicado
│   ├── vercel.json                 # Opcional: permite publicar o frontend na Vercel
│   ├── public/                     # Logotipos (claro e escuro), favicon, 404.html do GitHub Pages e inicio.js (tema e rota antes do React)
│   └── src/
│       ├── main.jsx / App.jsx      # Entrada e rotas (React Router)
│       ├── index.css               # Tokens da identidade visual
│       ├── services/api.js         # Cliente HTTP da API e controle da sessão (token)
│       ├── services/escola.js      # Categorias, alcances e textos dos perfis
│       ├── services/tema.js        # Modo claro/escuro
│       ├── hooks/                  # useModal (Esc e foco nas janelas) e useAviso
│       └── components/
│           ├── Welcome/            # Landing page
│           ├── Login/ Cadastro/    # Autenticação (cadastro de aluno com curso, período e série)
│           ├── Home/               # Calendário anual, Agenda (lista por dia), publicação por alcance e filtro por turma
│           ├── Perfil/             # Dados da conta, turma e troca de senha
│           ├── Gestao/             # Gestão de usuários (Admin e coordenação)
│           ├── NaoEncontrada/      # Página 404
│           ├── Dialogo/            # Janela de confirmação e aviso de sucesso
│           ├── BotaoSair.jsx       # Botão "Sair da conta" com confirmação
│           ├── LogoChronetec.jsx   # Logotipo nos modos claro e escuro
│           ├── TemaToggle.jsx      # Botão de modo claro/escuro
│           ├── RotaProtegida.jsx   # Bloqueia páginas para quem não fez login
│           └── icons/UiIcons.jsx   # Ícones SVG (nenhum emoji)
├── backend/                        # API REST (Node.js + Express)
│   ├── api/index.js                # Entrada da função serverless da Vercel
│   ├── vercel.json                 # Encaminha todas as rotas para a função
│   ├── .env.example                # Modelo das variáveis de ambiente
│   ├── src/
│   │   ├── app.js                  # App Express: middlewares e rotas
│   │   ├── server.js               # Servidor HTTP para execução local
│   │   ├── config.js               # Leitura das variáveis de ambiente
│   │   ├── errors.js               # Erros HTTP e respostas padronizadas
│   │   ├── permissoes.js           # Regras de visibilidade e edição de cada perfil
│   │   ├── dominio.js              # Cursos, períodos, séries, perfis e alcances
│   │   ├── turmas.js / usuarios.js # Consultas de turmas e de usuários com seus vínculos
│   │   ├── validacao.js            # Esquemas Zod compartilhados
│   │   ├── admin.js                # Cria a conta Admin a partir das variáveis ADMIN_*
│   │   ├── middleware/auth.js      # Geração e verificação do JWT
│   │   ├── routes/                 # auth.js, usuarios.js, compromissos.js, meta.js
│   │   └── db/
│   │       ├── index.js            # Conexão (PostgreSQL/Neon ou PGlite) e migração
│   │       └── schema.sql          # Criação das tabelas, índices e das 54 turmas
│   ├── scripts/seed-demo.js        # Contas e compromissos de demonstração
│   └── test/                       # Testes da API e da migração do banco
├── .github/workflows/
│   ├── deploy-pages.yml            # Build e publicação do frontend
│   └── backend-ci.yml              # Testes automáticos do backend
├── package.json                    # Atalhos para rodar frontend e backend
└── README.md
```

---

## 9. Banco de dados

Modelo relacional (versão 2):

```
cursos (sigla PK, nome) ───────────────┐
   │ 1:N                               │
turmas (id PK, curso FK, periodo,      │
        serie 1–3, UNIQUE)             │
   │ 1:N (alunos)        N:N            │ 1:N
usuarios ──────────── professor_turmas  coordenacoes
  id PK, nome, email UNIQUE,            (usuario_id FK, curso FK, periodo)
  rm UNIQUE, perfil, turma_id FK,
  ativo, senha_hash (bcrypt),
  criado_por FK, criado_em
   │ 1:N (autor)
compromissos ─────────── compromisso_turmas (N:N com turmas)
  id PK, autor_id FK, escopo ('pessoal' | 'turma' | 'curso' | 'escola'),
  curso, periodo (só no escopo 'curso'), titulo,
  tipo ('evento' | 'tarefa' | 'prova' | 'prazo'), data, horario,
  descricao, criado_em, atualizado_em, atualizado_por FK
```

| Tabela | Finalidade |
| :--- | :--- |
| `cursos` | Os seis cursos técnicos (DS, ADM, LOG, ELO, ELT, MEC). |
| `turmas` | As 54 turmas (curso × período × série), criadas automaticamente. |
| `usuarios` | Contas dos cinco perfis. Todo aluno tem uma turma (`CHECK`); um índice único parcial garante **no máximo um Admin**. |
| `professor_turmas` | Turmas que cada professor leciona. |
| `coordenacoes` | Cursos e períodos de cada coordenador (cada combinação pode ter um coordenador diferente). |
| `compromissos` | Os compromissos, com o alcance (`escopo`). `CHECK`s garantem que curso e período só existam no escopo `curso`. |
| `compromisso_turmas` | Turmas que recebem um compromisso de escopo `turma` (pode ser mais de uma). |
| `schema_versao` | Versão do esquema, usada na migração automática. |

- Ao excluir a própria conta (só alunos podem), os compromissos pessoais vão junto. Contas da equipe são **desativadas** (`ativo = false`) em vez de excluídas, para preservar o que publicaram.
- A API cria e atualiza as tabelas sozinha ao iniciar. Um banco da versão 1 (com as antigas tabelas `usuarios` e `compromissos`) é recriado no modelo novo; a operação roda dentro de uma transação protegida por *advisory lock*, para que duas instâncias da Vercel não migrem ao mesmo tempo.
- O script completo está em [`backend/src/db/schema.sql`](./backend/src/db/schema.sql).

---

## 10. API REST

Base: `https://chronetec-github-io.vercel.app/api`. Todas as respostas são JSON; erros vêm no formato `{ "erro": "mensagem" }`. As rotas marcadas com 🔒 exigem o cabeçalho `Authorization: Bearer <token>`.

| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Verifica se a API e o banco estão no ar. |
| `GET` | `/api/meta` | Cursos, períodos, séries, turmas, categorias, perfis e alcances (usado nos formulários). |
| `POST` | `/api/auth/cadastro` | Cria uma conta de **aluno**. Corpo: `nome`, `email`, `rm`, `turmaId`, `senha`. Retorna `token` e `usuario`. |
| `POST` | `/api/auth/login` | Login com e-mail **ou** RM. Corpo: `login`, `senha`. Retorna `token` e `usuario`. |
| `GET` 🔒 | `/api/usuarios/me` | Dados do usuário logado e suas `permissoes` (alcances, turmas e coordenações em que pode publicar, perfis que pode criar). |
| `PATCH` 🔒 | `/api/usuarios/me` | Altera o nome, a turma (aluno) ou a senha (`senhaAtual` + `novaSenha`). |
| `DELETE` 🔒 | `/api/usuarios/me` | Exclui a conta e os compromissos pessoais (somente alunos). |
| `GET` 🔒 | `/api/usuarios?perfil=&busca=` | Gestão: lista as contas que o usuário gerencia (Admin: todas; coordenador: professores e alunos dos seus cursos). |
| `GET` 🔒 | `/api/usuarios/:id` | Gestão: uma conta com seus vínculos. |
| `POST` 🔒 | `/api/usuarios` | Gestão: cria conta. Admin cria Aluno, Professor, Coordenador e Secretaria; coordenador cria Professor. Corpo: `nome`, `email`, `rm`, `perfil`, `senha`, `turmaId`, `turmaIds`, `coordenacoes`. |
| `PATCH` 🔒 | `/api/usuarios/:id` | Gestão: altera a conta (Admin: todos os campos, inclusive `ativo` e senha; coordenador: as turmas dos professores, dentro dos seus cursos, e a senha de professores e alunos que gerencia). |
| `GET` 🔒 | `/api/compromissos?year=2026&turmaId=` | Compromissos visíveis para o usuário no ano (também aceita `from` e `to`; `turmaId` filtra por turma). |
| `GET` 🔒 | `/api/compromissos/:id` | Um compromisso. |
| `POST` 🔒 | `/api/compromissos` | Cria. Corpo: `title`, `type`, `date` (AAAA-MM-DD), `time` (HH:MM, opcional), `description`, `scope` (`pessoal`, `turma`, `curso` ou `escola`), `turmaIds` (escopo turma), `course` e `period` (escopo curso). |
| `PUT` 🔒 | `/api/compromissos/:id` | Altera, se o perfil tiver permissão. |
| `DELETE` 🔒 | `/api/compromissos/:id` | Exclui, se o perfil tiver permissão. |

Cada compromisso devolvido traz `scope`, `turmas`, `course`, `period`, `author`, `mine` e `canEdit`. Tentativas fora da permissão do perfil recebem `403`, e compromissos que o usuário não pode ver recebem `404`.

Exemplo:

```bash
curl -X POST https://chronetec-github-io.vercel.app/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"login":"seuemail@etec.sp.gov.br","senha":"sua-senha"}'
```

---

## 11. Como executar localmente

**Pré-requisito:** [Node.js](https://nodejs.org/) 22 ou superior. Não é preciso instalar PostgreSQL: sem `DATABASE_URL`, o backend usa o **PGlite** (PostgreSQL embutido).

```bash
git clone https://github.com/Chronetec/Chronetec.github.io.git
cd Chronetec.github.io
npm run install:all          # instala backend e frontend
```

Em um terminal, o backend (http://localhost:3000/api):

```bash
cp backend/.env.example backend/.env    # opcional: ajuste as variáveis
npm run dev:backend
```

Em outro terminal, o frontend (http://localhost:5173):

```bash
npm run dev:frontend
```

Outros comandos:

```bash
npm test          # testes de integração da API
npm run lint      # ESLint do frontend
npm run build     # build de produção do frontend
```

Para usar um PostgreSQL de verdade localmente, defina `DATABASE_URL` em `backend/.env`.

**Contas para testar cada perfil.** Defina em `backend/.env` as variáveis `ADMIN_EMAIL`, `ADMIN_PASSWORD` e `ADMIN_NOME` (a conta Admin é criada ao iniciar a API) e `DEMO_PASSWORD`. Depois rode:

```bash
npm --prefix backend run seed:demo
```

O script cria as contas de demonstração de Secretaria, Coordenador (DS Noturno), Professor e Aluno (1º DS Noturno), todas com a senha de `DEMO_PASSWORD`, e alguns compromissos de exemplo. Pode ser executado mais de uma vez. Para criar as mesmas contas no banco de produção, rode-o com a `DATABASE_URL` do Neon definida.

---

## 12. Como publicar (deploy)

### Backend na Vercel + banco no Neon

1. Em [vercel.com](https://vercel.com), crie um projeto importando o repositório `Chronetec/Chronetec.github.io`.
2. Em **Root Directory**, escolha `backend`. Nome do projeto: `chronetec-github-io`. Framework: **Other**.
3. Em **Storage → Neon (Postgres)**, crie um banco e conecte-o ao projeto (isso cria a variável `DATABASE_URL`).
4. Em **Settings → Environment Variables**, adicione:
   - `JWT_SECRET`: um texto aleatório longo (gere com `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`);
   - `CORS_ORIGIN`: `https://chronetec.github.io`;
   - `ADMIN_EMAIL`, `ADMIN_PASSWORD` (mínimo 10 caracteres) e `ADMIN_NOME`: dados da conta Admin.
5. Faça o deploy e confira `https://<seu-projeto>.vercel.app/api/health`.
6. Se o domínio de produção (Settings → Domains) for diferente de `chronetec-github-io.vercel.app`, atualize `VITE_API_URL` em `frontend/.env.production` e os links deste README.

### Frontend no GitHub Pages

Automático: cada *push* na `main` que altera `frontend/` executa o workflow de publicação (em **Settings → Pages**, a origem deve ser **GitHub Actions**).

> Opcional: o frontend também pode ser publicado na Vercel (outro projeto, com *Root Directory* `frontend`). Nesse caso, inclua o novo domínio em `CORS_ORIGIN`.

---

## 13. Identidade visual

### 13.1 Logotipo

O símbolo da Chronetec se apoia em três decisões de design, todas ligadas ao nome e à proposta do projeto:

| Elemento | Significado |
| :--- | :--- |
| **A letra "C"** | Inicial de **Chronetec**. O arco aberto que forma a marca é, ao mesmo tempo, a letra e a moldura do relógio. |
| **O relógio** | Deriva de *chronos* (tempo), raiz do nome. Os ponteiros marcam o eixo central da proposta: organizar o tempo do ano letivo. |
| **Os três pontos coloridos** | Representam os três públicos que o sistema atende, ao redor do relógio para indicar que todos compartilham o mesmo calendário. |

| Cor | Código HEX | Público representado |
| :--- | :--- | :--- |
| Índigo | `#5B61E8` | Estudantes |
| Ciano | `#35C6D4` | Professores e coordenação |
| Vermelho | `#C81928` | Secretaria e direção |

O traço do "C" e os ponteiros usam o Navy Profundo `#132238`, a mesma cor de texto da interface.

Arquivos: [`chronetec-logo.svg`](./frontend/public/chronetec-logo.svg) (logotipo), [`chronetec-mark.svg`](./frontend/public/chronetec-mark.svg) (símbolo) e [`favicon.svg`](./frontend/public/favicon.svg). São vetoriais (SVG), nítidos em qualquer tamanho.

### 13.2 Paleta de cores da interface

| Cor | Finalidade | HEX |
| :--- | :--- | :--- |
| **Principal** | Índigo: botões de ação, links, destaques | `#5B61E8` |
| **Secundária** | Navy Profundo: títulos e texto escuro | `#132238` |
| **Destaque 1** | Verde Menta: projetos práticos e status de sucesso | `#63D7B0` |
| **Destaque 2** | Âmbar Dourado: eventos culturais e avisos | `#F9C45C` |
| **Destaque 3** | Coral: avaliações e datas críticas | `#FF847C` |
| **Fundo** | Off-White / Gelo | `#FBFBFE` |
| **Texto suave** | Muted Slate: parágrafos e legendas | `#5F6D82` |

### 13.3 Tipografia

- **Títulos:** `Manrope` (600, 700 e 800).
- **Textos:** `DM Sans` (400, 500, 600 e 700).

---

## 14. Acessibilidade e responsividade

| Item | Como foi atendido |
| :--- | :--- |
| **Textos alternativos** | Imagens informativas com `alt` descritivo; SVGs decorativos com `aria-hidden="true"`. |
| **Contraste** | Paleta verificada para contraste AA entre texto e fundos. |
| **HTML semântico** | `header`, `nav`, `main`, `section`, `article` e `footer`, com hierarquia de títulos sem saltos. |
| **Foco e rótulos** | Estados de foco visíveis, rótulos em todos os campos e `aria-label` nos botões só com ícone. |
| **Navegação por teclado** | Link "Pular para o conteúdo principal" e menu móvel com `aria-expanded`/`aria-controls`. |
| **Mensagens dinâmicas** | Erros e avisos dos formulários anunciados por leitores de tela (`role="alert"` / `role="status"`). |
| **Janelas (modais)** | Fecham com Esc, mantêm o foco do teclado dentro da janela, devolvem o foco ao fechar e pedem confirmação antes de excluir compromissos. Ações concluídas são anunciadas em um aviso (`role="status"`). |
| **Sem emojis na interface** | Todos os símbolos são SVG vetoriais. |
| **Movimento reduzido** | Respeito a `prefers-reduced-motion`. |
| **Modo escuro** | Tema escuro em todas as telas do aplicativo, com cores definidas por variáveis CSS; a escolha fica salva no navegador e, na primeira visita, segue o tema do sistema. A página de apresentação permanece no tema claro. |
| **Legibilidade** | Números do calendário, marcadores coloridos e textos de apoio ampliados; a agenda oferece uma leitura em lista, dia a dia. |

A landing page foi verificada sem rolagem horizontal e sem elementos fora da área visível em 320×568, 390×844, 768×1024, 1366×768 e 1920×1080. No calendário, os doze meses viram um carrossel mensal com gesto de deslizar em telas de até 860 px.

---

## 15. Limitações conhecidas e melhorias futuras

Durante o QA e o teste de segurança, alguns pontos ficaram mapeados para as próximas versões. Eles foram deixados de fora da entrega de forma consciente, por exigirem serviços externos, mudanças de infraestrutura ou decisões da escola.

### 15.1 Segurança

| Ponto | Situação atual | Melhoria planejada |
| :--- | :--- | :--- |
| **Cadastro aberto de alunos** | Qualquer pessoa pode criar uma conta de aluno e escolher uma turma, passando a ver os compromissos institucionais dela. | Aceitar apenas e-mails institucionais (`@etec.sp.gov.br`), conferir o RM em uma lista fornecida pela secretaria ou exigir aprovação da coordenação. |
| **Token de sessão no navegador** | O token JWT fica no `localStorage`; o risco de roubo por XSS é reduzido pela política de segurança de conteúdo (CSP) e pelo React, que não interpreta HTML digitado. | Usar um cookie `HttpOnly`, o que exige frontend e API no mesmo domínio (por exemplo, um domínio próprio para a Chronetec). |
| **Proteção contra clickjacking no site** | O GitHub Pages não permite cabeçalhos HTTP próprios, e a diretiva `frame-ancestors` não funciona em `<meta>`. A API já envia esses cabeçalhos. | Hospedar o frontend em um serviço que aceite cabeçalhos (Vercel, Netlify ou Cloudflare Pages). |
| **Histórico de alterações** | O banco guarda quem criou e quem alterou por último cada compromisso, mas não o histórico completo. | Registro de auditoria (quem alterou o quê e quando), visível para a coordenação e o Admin. |

### 15.2 Funcionalidades

- **Recuperação de senha por e-mail:** hoje a senha é redefinida pela coordenação ou pelo Admin; o envio de um link por e-mail depende de um serviço de envio (como o Resend) e de um domínio configurado.
- **Lembretes e notificações** por e-mail ou no celular antes de provas e prazos.
- **Aviso por e-mail sobre conflitos confirmados:** hoje o sistema alerta na tela quem está marcando um compromisso em uma data que já tem outro para o mesmo público, mas a pessoa pode salvar mesmo assim. Nesse caso, quem publicou o compromisso que já existia (professor, coordenação ou secretaria) receberia um e-mail informando que outra atividade foi marcada para as mesmas turmas naquele dia, com o nome de quem marcou, para que os dois possam combinar uma nova data.
- **Exportação para o Google Agenda e outros calendários** (arquivo `.ics` ou assinatura de calendário).
- **Compromissos recorrentes** (por exemplo, toda segunda-feira) e **anexos ou links** nos compromissos.
- **Busca** de compromissos por título.
- **Importação de alunos em lote** por planilha na tela de Gestão, além de **paginação** para escolas com muitos usuários.
- **Modo escuro na página de apresentação**, que hoje permanece no tema claro.
- **Login com Conta Google** institucional.

---

## 16. Contato

Dúvidas sobre o projeto: **chronetec@gmail.com** ou uma *issue* no repositório.
