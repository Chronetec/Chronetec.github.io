import { ZodError } from 'zod';

// Erro com status HTTP e mensagem pensada para ser exibida ao usuário.
export class ErroHttp extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status;
  }
}

// eslint-disable-next-line no-unused-vars
export function tratarErros(erro, req, res, next) {
  if (erro instanceof ZodError) {
    const primeiro = erro.issues[0];
    return res.status(400).json({ erro: primeiro?.message || 'Dados inválidos.', campo: primeiro?.path?.join('.') });
  }
  if (erro instanceof ErroHttp) {
    return res.status(erro.status).json({ erro: erro.message });
  }
  if (erro?.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'Corpo da requisição em JSON inválido.' });
  }
  if (erro?.type === 'entity.too.large') {
    return res.status(413).json({ erro: 'Dados grandes demais.' });
  }
  // Demais erros do leitor do corpo (codificação, tipo de conteúdo etc.).
  if (erro?.expose && erro.status >= 400 && erro.status < 500) {
    return res.status(erro.status).json({ erro: 'Requisição inválida.' });
  }
  // Violação de UNIQUE no PostgreSQL.
  if (erro?.code === '23505') {
    return res.status(409).json({ erro: 'Registro já existente.' });
  }
  console.error(erro);
  return res.status(500).json({ erro: 'Erro interno do servidor.' });
}
