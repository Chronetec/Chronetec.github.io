// Cliente HTTP da API Chronetec.
// O endereço da API vem de VITE_API_URL (ver frontend/.env.example); em
// desenvolvimento, sem a variável, usa o backend local na porta 3000.
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

const CHAVE_TOKEN = 'chronetec-token';
const CHAVE_USUARIO = 'usuario';

export class ErroApi extends Error {
  constructor(mensagem, status) {
    super(mensagem);
    this.status = status;
  }
}

const ler = (chave) => { try { return localStorage.getItem(chave); } catch { return null; } };
const gravar = (chave, valor) => { try { localStorage.setItem(chave, valor); } catch { /* armazenamento indisponível */ } };
const apagar = (chave) => { try { localStorage.removeItem(chave); } catch { /* armazenamento indisponível */ } };

// Lê a data de expiração do JWT (sem validar a assinatura, que é papel do servidor).
function expiracao(token) {
  try {
    const parte = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(parte));
    return typeof exp === 'number' ? exp * 1000 : 0;
  } catch {
    return 0;
  }
}

export const sessao = {
  token: () => ler(CHAVE_TOKEN),
  // Há um token com formato válido e ainda dentro da validade? Um token vencido
  // ou corrompido é descartado na hora.
  valida() {
    const token = ler(CHAVE_TOKEN);
    if (!token) return false;
    if (expiracao(token) > Date.now()) return true;
    this.encerrar();
    return false;
  },
  usuario: () => { try { return JSON.parse(ler(CHAVE_USUARIO)) || null; } catch { return null; } },
  salvar({ token, usuario }) {
    if (token) gravar(CHAVE_TOKEN, token);
    if (usuario) gravar(CHAVE_USUARIO, JSON.stringify(usuario));
  },
  encerrar() { apagar(CHAVE_TOKEN); apagar(CHAVE_USUARIO); },
};

async function requisitar(caminho, { method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = sessao.token();
  if (token) headers.Authorization = `Bearer ${token}`;

  let resposta;
  try {
    resposta = await fetch(`${API_URL}/api${caminho}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ErroApi('Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.', 0);
  }

  if (resposta.status === 204) return null;
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    // Token ausente, inválido, expirado ou conta desativada: encerra a sessão local.
    if (resposta.status === 401 && token) sessao.encerrar();
    throw new ErroApi(dados.erro || 'Algo deu errado. Tente novamente.', resposta.status);
  }
  return dados;
}

const consulta = (parametros) => {
  const busca = new URLSearchParams();
  Object.entries(parametros).forEach(([chave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== '') busca.set(chave, valor);
  });
  const texto = busca.toString();
  return texto ? `?${texto}` : '';
};

// Cursos, períodos e turmas mudam raramente: uma busca por sessão do navegador.
let metaPromise;

export const api = {
  meta() {
    if (!metaPromise) metaPromise = requisitar('/meta').catch((erro) => { metaPromise = undefined; throw erro; });
    return metaPromise;
  },

  cadastrar: (dados) => requisitar('/auth/cadastro', { method: 'POST', body: dados }),
  entrar: (login, senha) => requisitar('/auth/login', { method: 'POST', body: { login, senha } }),

  meuPerfil: () => requisitar('/usuarios/me'),
  atualizarPerfil: (dados) => requisitar('/usuarios/me', { method: 'PATCH', body: dados }),

  listarCompromissos: (ano, turmaId) => requisitar(`/compromissos${consulta({ year: ano, turmaId })}`),
  listarPeriodo: (de, ate, turmaId) => requisitar(`/compromissos${consulta({ from: de, to: ate, turmaId })}`),
  criarCompromisso: (dados) => requisitar('/compromissos', { method: 'POST', body: dados }),
  atualizarCompromisso: (id, dados) => requisitar(`/compromissos/${encodeURIComponent(id)}`, { method: 'PUT', body: dados }),
  excluirCompromisso: (id) => requisitar(`/compromissos/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  listarUsuarios: (filtro = {}) => requisitar(`/usuarios${consulta(filtro)}`),
  criarUsuario: (dados) => requisitar('/usuarios', { method: 'POST', body: dados }),
  atualizarUsuario: (id, dados) => requisitar(`/usuarios/${encodeURIComponent(id)}`, { method: 'PATCH', body: dados }),
};
