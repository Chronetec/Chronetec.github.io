import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { ErroHttp } from '../errors.js';

export function gerarToken(usuario) {
  return jwt.sign({ perfil: usuario.perfil }, config.jwtSegredo, {
    subject: String(usuario.id),
    expiresIn: config.jwtValidade,
  });
}

// Exige o cabeçalho "Authorization: Bearer <token>" e preenche req.usuario.
export function exigirAutenticacao(req, res, next) {
  const [esquema, token] = (req.headers.authorization || '').split(' ');
  if (esquema !== 'Bearer' || !token) {
    return next(new ErroHttp(401, 'Faça login para continuar.'));
  }
  try {
    const dados = jwt.verify(token, config.jwtSegredo);
    req.usuario = { id: Number(dados.sub), perfil: dados.perfil };
    return next();
  } catch {
    return next(new ErroHttp(401, 'Sessão expirada. Faça login novamente.'));
  }
}

export const podePublicarInstitucional = (perfil) => perfil === 'Professor' || perfil === 'Funcionário';
