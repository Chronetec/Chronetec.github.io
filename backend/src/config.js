// Configurações lidas das variáveis de ambiente (ver .env.example).

const emProducao = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

if (emProducao && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET precisa estar definido em produção.');
}

export const config = {
  porta: Number(process.env.PORT) || 3000,
  jwtSegredo: process.env.JWT_SECRET || 'segredo-apenas-para-desenvolvimento',
  jwtValidade: process.env.JWT_EXPIRES_IN || '7d',
  // Origens autorizadas a chamar a API pelo navegador, separadas por vírgula.
  origensPermitidas: (process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((origem) => origem.trim())
    .filter(Boolean),
};
