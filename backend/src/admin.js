import bcrypt from 'bcryptjs';

// Cria a conta Admin única a partir das variáveis de ambiente ADMIN_EMAIL,
// ADMIN_PASSWORD e ADMIN_NOME, caso ainda não exista nenhum Admin.
// A senha nunca fica no código nem no repositório.
export async function garantirAdmin(cliente) {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const senha = process.env.ADMIN_PASSWORD;
  if (!email || !senha) return;
  if (senha.length < 10) {
    console.warn('ADMIN_PASSWORD precisa de pelo menos 10 caracteres: conta Admin não criada.');
    return;
  }
  const existente = await cliente.query("SELECT 1 FROM usuarios WHERE perfil = 'Admin'");
  if (existente.rows.length) return;
  const hash = await bcrypt.hash(senha, 10);
  await cliente.query(
    `INSERT INTO usuarios (nome, email, perfil, senha_hash) VALUES ($1, $2, 'Admin', $3)
     ON CONFLICT DO NOTHING`,
    [process.env.ADMIN_NOME?.trim() || 'Administrador Chronetec', email, hash],
  );
}
