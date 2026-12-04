import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { ErroHttp } from '../errors.js';
import { carregarContexto } from '../permissoes.js';

// O token carrega só o id e a versão da sessão (ver usuarios.sessao_versao).
export function gerarToken(id, sessaoVersao = 0) {
  return jwt.sign({ v: sessaoVersao }, config.jwtSegredo, {
    algorithm: 'HS256',
    subject: String(id),
    expiresIn: config.jwtValidade,
  });
}

// Exige o cabeçalho "Authorization: Bearer <token>" e preenche req.ctx com o
// usuário e tudo o que ele alcança (turma, turmas lecionadas, coordenações).
export async function exigirAutenticacao(req, res, next) {
  const [esquema, token] = (req.headers.authorization || '').split(' ');
  if (esquema !== 'Bearer' || !token) {
    return next(new ErroHttp(401, 'Faça login para continuar.'));
  }
  let conteudo;
  try {
    conteudo = jwt.verify(token, config.jwtSegredo, { algorithms: ['HS256'] });
  } catch {
    return next(new ErroHttp(401, 'Sessão expirada. Faça login novamente.'));
  }
  try {
    req.ctx = await carregarContexto(Number(conteudo.sub), conteudo.v);
    return next();
  } catch (erro) {
    return next(erro);
  }
}
