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
15. [Contato](#15-contato)

---

## 1. Nome do projeto

**Chronetec**: calendário acadêmico unificado da Etec Bento Quirino.

---

## 2. Integrantes

| Nome completo | RM | Função principal |
| :--- | :--- | :--- |
| **Murilo Monteiro Zanetti** | _a preencher_ | Desenvolvimento full-stack: frontend e design system, backend (API REST), modelagem e persistência dos dados, identidade visual e pipeline de publicação. |
| **Felipe Torres Gonzalez** | _a preencher_ | Desenvolvimento frontend: construção das telas em React, componentização, responsividade, usabilidade e acessibilidade. |

---

## 3. Descrição do projeto

A **Chronetec** é uma aplicação web desenvolvida no Projeto Integrador para a **Etec Bento Quirino**. Ela reúne em um único calendário todos os compromissos do ano letivo: avaliações, entregas de trabalhos, prazos, feiras tecnológicas e eventos da escola.

### O problema identificado na Etec Bento Quirino

Estudantes do ensino médio e técnico convivem com muitas disciplinas e prazos simultâneos. Hoje as datas de provas e entregas ficam espalhadas em murais físicos, fotos da lousa e grupos de mensagens. Isso causa:

- esquecimento de prazos de entrega e relatórios;
- acúmulo de avaliações no mesmo dia, marcadas por professores diferentes;
- dificuldade da coordenação e da secretaria para enxergar o calendário do bimestre como um todo.

### A solução

A Chronetec oferece um painel digital centralizado, acessível no computador ou no celular, em que:

- cada pessoa cria uma **conta** (aluno, professor ou funcionário) e acessa seu calendário de qualquer dispositivo;
- o **aluno** registra seus compromissos pessoais (provas, tarefas, prazos e eventos), identificados por cores;
- **professores e funcionários** podem publicar **compromissos institucionais**, que aparecem automaticamente no calendário de toda a comunidade escolar (por exemplo, uma feira tecnológica ou o prazo de um projeto);
- os dados ficam guardados em um **banco de dados PostgreSQL** na nuvem, com senhas criptografadas, em vez de ficarem presos ao navegador.

### Público-alvo

| Perfil | Necessidades atendidas |
| :--- | :--- |
| **Estudantes do ensino médio e técnico** | Organização pessoal dos prazos, menos ansiedade antes das provas e consulta rápida pelo celular. |
| **Professores e coordenadores** | Publicação oficial de datas para todos e visão do volume de avaliações antes de marcar novas entregas. |
| **Gestão escolar e secretaria** | Divulgação de marcos institucionais, feiras e conselhos de classe. |

---

## 4. Objetivos

**Objetivo geral:** centralizar o calendário acadêmico da Etec Bento Quirino em uma aplicação web acessível, para que nenhum prazo ou avaliação seja esquecido.

**Objetivos específicos e resultados esperados:**

1. Permitir cadastro e login seguros, com senha criptografada e acesso por e-mail ou RM.
2. Oferecer um calendário anual (e mensal em telas pequenas) com os compromissos destacados por categoria: **prova**, **tarefa**, **prazo** e **evento**.
3. Permitir que professores e funcionários publiquem compromissos institucionais visíveis para todos os usuários.
4. Guardar os dados em um banco de dados na nuvem, para que fiquem disponíveis em qualquer dispositivo.
5. Garantir uma interface responsiva e acessível (contraste AA, navegação por teclado, HTML semântico).
6. Disponibilizar a aplicação online, com publicação automatizada a cada atualização do repositório.

---

## 5. Metodologia

O desenvolvimento foi incremental, em etapas curtas, com versionamento no GitHub e commits convencionais em português.

| Etapa | Procedimentos |
| :--- | :--- |
| **1. Levantamento de necessidades** | Observação da rotina escolar e conversa com estudantes sobre como as datas de provas e entregas são divulgadas. Definição do problema e do público-alvo. |
| **2. Identidade visual e prototipação** | Criação do nome, do logotipo, da paleta de cores e da tipografia; esboço das telas (landing page, login, cadastro, calendário e perfil). |
| **3. Frontend** | Implementação das telas em React com Vite, componentização, design system com variáveis CSS, responsividade (de 320 px a 1920 px) e acessibilidade. Primeira publicação no GitHub Pages. |
| **4. Modelagem do banco de dados** | Definição das entidades `usuarios` e `compromissos`, seus relacionamentos e restrições (unicidade de e-mail e RM, categorias e perfis válidos). |
| **5. Backend (API REST)** | Implementação da API em Node.js com Express: autenticação com JWT, criptografia de senhas com bcrypt, validação dos dados com Zod, regras de permissão por perfil e tratamento de erros. |
| **6. Integração** | Substituição do armazenamento local (`localStorage`) pelas chamadas à API; rotas protegidas; mensagens de erro e estados de carregamento. |
| **7. Testes** | 17 testes de integração automatizados da API (`node:test` + Supertest), executados com PGlite e também contra um PostgreSQL 17 real; teste manual de ponta a ponta no navegador (cadastro, login por RM, criação e exclusão de compromissos, permissões). |
| **8. Publicação** | Frontend no GitHub Pages e API na Vercel, com banco PostgreSQL no Neon; integração contínua com GitHub Actions. |

---

## 6. Tecnologias utilizadas

### 6.1 Banco de dados

| Tecnologia | Descrição e uso no projeto |
| :--- | :--- |
| **PostgreSQL** | Banco de dados **relacional** (SQL) de código aberto. Guarda os usuários e os compromissos em duas tabelas relacionadas por chave estrangeira, com restrições de integridade (`UNIQUE`, `CHECK`, `ON DELETE CASCADE`) e índices para as consultas por data. |
| **Neon** | Serviço de PostgreSQL gerenciado e *serverless* na nuvem (plano gratuito), usado em produção. Integra-se diretamente à Vercel. |
| **PGlite** | PostgreSQL compilado para WebAssembly que roda dentro do Node.js. Usado no desenvolvimento local e nos testes automatizados, sem precisar instalar um servidor de banco. |

### 6.2 Ferramentas e recursos de Inteligência Artificial (IA)

| Ferramenta | Como foi empregada |
| :--- | :--- |
| **Claude Code (Anthropic)** | Assistente de programação com IA usado no desenvolvimento do backend: apoio na reorganização do repositório em `frontend/` e `backend/`, na escrita da API REST, da modelagem do banco, dos testes automatizados, na integração do frontend com a API e na documentação. Todo o código gerado foi revisado, testado e validado pela equipe. |
| _a preencher_ | _Descrever aqui outras ferramentas de IA usadas pela equipe (por exemplo, no frontend, na identidade visual ou na pesquisa), se houver._ |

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

Para avaliar, basta acessar a aplicação, clicar em **Criar conta** e escolher um perfil. Com o perfil **Professor** ou **Funcionário** é possível publicar compromissos institucionais, que aparecem para qualquer aluno cadastrado.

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
 Neon ── PostgreSQL gerenciado na nuvem (tabelas usuarios e compromissos)
```

- **Frontend:** site estático servido pela CDN do GitHub Pages; o roteamento das páginas é feito no navegador (SPA), com `public/404.html` resolvendo links diretos como `/login`.
- **Backend:** função serverless da Vercel (runtime Node.js 22). Não há servidor ligado o tempo todo: a função sobe sob demanda e escala automaticamente. A mesma aplicação Express roda localmente com `npm run dev`.
- **Banco:** PostgreSQL serverless do Neon (plano gratuito), acessado com TLS.
- **Segurança:** senhas guardadas apenas como hash bcrypt; autenticação por token JWT com validade de 7 dias; CORS restrito ao domínio do frontend; limite de 30 tentativas de login/cadastro a cada 15 minutos por IP; cabeçalhos de segurança com Helmet; validação de todas as entradas.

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
│   ├── public/                     # Logotipo, favicon e 404.html do GitHub Pages
│   └── src/
│       ├── main.jsx / App.jsx      # Entrada e rotas (React Router)
│       ├── index.css               # Tokens da identidade visual
│       ├── services/api.js         # Cliente HTTP da API e controle da sessão (token)
│       └── components/
│           ├── Welcome/            # Landing page
│           ├── Login/ Cadastro/    # Autenticação
│           ├── Home/               # Calendário acadêmico
│           ├── Perfil/             # Dados da conta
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
│   │   ├── middleware/auth.js      # Geração e verificação do JWT
│   │   ├── routes/                 # auth.js, usuarios.js, compromissos.js
│   │   └── db/
│   │       ├── index.js            # Conexão (PostgreSQL/Neon ou PGlite)
│   │       └── schema.sql          # Criação das tabelas e índices
│   └── test/api.test.js            # Testes de integração da API
├── .github/workflows/
│   ├── deploy-pages.yml            # Build e publicação do frontend
│   └── backend-ci.yml              # Testes automáticos do backend
├── package.json                    # Atalhos para rodar frontend e backend
└── README.md
```

---

## 9. Banco de dados

Modelo relacional com duas tabelas:

```
usuarios                                compromissos
─────────────────────────────           ─────────────────────────────────────
id           SERIAL  PK        1 ──┐    id             SERIAL  PK
nome         VARCHAR(120)          │    usuario_id     INTEGER FK → usuarios.id
email        VARCHAR(160) UNIQUE   └──N titulo         VARCHAR(120)
rm           VARCHAR(20)  UNIQUE        tipo           'evento' | 'tarefa' | 'prova' | 'prazo'
perfil       'Aluno' | 'Professor'      data           DATE
             | 'Funcionário'            horario        TIME (opcional)
senha_hash   VARCHAR(100) (bcrypt)      descricao      VARCHAR(1000)
criado_em    TIMESTAMPTZ                institucional  BOOLEAN
                                        criado_em      TIMESTAMPTZ
```

- Um usuário possui vários compromissos (1:N). Ao excluir a conta, seus compromissos são excluídos (`ON DELETE CASCADE`).
- Compromissos com `institucional = true` são visíveis para todos os usuários; os demais, apenas para o autor.
- Somente usuários com perfil **Professor** ou **Funcionário** podem criar compromissos institucionais, e só o autor pode alterá-los ou excluí-los.
- O script completo está em [`backend/src/db/schema.sql`](./backend/src/db/schema.sql).

---

## 10. API REST

Base: `https://chronetec-github-io.vercel.app/api`. Todas as respostas são JSON; erros vêm no formato `{ "erro": "mensagem" }`. As rotas marcadas com 🔒 exigem o cabeçalho `Authorization: Bearer <token>`.

| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Verifica se a API e o banco estão no ar. |
| `POST` | `/api/auth/cadastro` | Cria a conta. Corpo: `nome`, `email`, `rm` (opcional), `perfil`, `senha`. Retorna `token` e `usuario`. |
| `POST` | `/api/auth/login` | Login com e-mail **ou** RM. Corpo: `login`, `senha`. Retorna `token` e `usuario`. |
| `GET` 🔒 | `/api/usuarios/me` | Dados do usuário logado. |
| `PATCH` 🔒 | `/api/usuarios/me` | Altera o nome. Corpo: `nome`. |
| `DELETE` 🔒 | `/api/usuarios/me` | Exclui a conta e seus compromissos. |
| `GET` 🔒 | `/api/compromissos?year=2026` | Compromissos pessoais + institucionais do ano (também aceita `from` e `to`). |
| `GET` 🔒 | `/api/compromissos/:id` | Um compromisso. |
| `POST` 🔒 | `/api/compromissos` | Cria. Corpo: `title`, `type`, `date` (AAAA-MM-DD), `time` (HH:MM, opcional), `description`, `institutional`. |
| `PUT` 🔒 | `/api/compromissos/:id` | Altera (somente o autor). |
| `DELETE` 🔒 | `/api/compromissos/:id` | Exclui (somente o autor). |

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

---

## 12. Como publicar (deploy)

### Backend na Vercel + banco no Neon

1. Em [vercel.com](https://vercel.com), crie um projeto importando o repositório `Chronetec/Chronetec.github.io`.
2. Em **Root Directory**, escolha `backend`. Nome do projeto: `chronetec-github-io`. Framework: **Other**.
3. Em **Storage → Neon (Postgres)**, crie um banco e conecte-o ao projeto (isso cria a variável `DATABASE_URL`).
4. Em **Settings → Environment Variables**, adicione:
   - `JWT_SECRET`: um texto aleatório longo (gere com `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`);
   - `CORS_ORIGIN`: `https://chronetec.github.io`.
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
| **Texto suave** | Muted Slate: parágrafos e legendas | `#65758B` |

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
| **Sem emojis na interface** | Todos os símbolos são SVG vetoriais. |
| **Movimento reduzido** | Respeito a `prefers-reduced-motion`. |

A landing page foi verificada sem rolagem horizontal e sem elementos fora da área visível em 320×568, 390×844, 768×1024, 1366×768 e 1920×1080. No calendário, os doze meses viram um carrossel mensal com gesto de deslizar em telas de até 860 px.

---

## 15. Contato

Dúvidas sobre o projeto: **chronetec@gmail.com** ou uma *issue* no repositório.
