import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { ErroHttp } from '../errors.js';
import { carregarContexto } from '../permissoes.js';

export function gerarToken(usuario) {
  return jwt.sign({}, config.jwtSegredo, {
    subject: String(usuario.id),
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
  let usuarioId;
  try {
    usuarioId = Number(jwt.verify(token, config.jwtSegredo).sub);
  } catch {
    return next(new ErroHttp(401, 'Sessão expirada. Faça login novamente.'));
  }
  try {
    req.ctx = await carregarContexto(usuarioId);
    return next();
  } catch (erro) {
    return next(erro);
  }
}
