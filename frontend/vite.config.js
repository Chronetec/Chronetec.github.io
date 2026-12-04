import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Política de segurança de conteúdo (CSP) do site publicado. O GitHub Pages
// não permite cabeçalhos HTTP próprios, então ela vai em uma <meta> no
// index.html. Só no build: o servidor de desenvolvimento do Vite usa scripts
// inline que a política bloquearia.
function politicaDeSeguranca(apiUrl) {
  const api = new URL(apiUrl).origin
  const diretivas = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data:",
    `connect-src 'self' ${api}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ]
  return {
    name: 'chronetec-csp',
    apply: 'build',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: diretivas.join('; ') }, injectTo: 'head-prepend' },
      { tag: 'meta', attrs: { name: 'referrer', content: 'strict-origin-when-cross-origin' }, injectTo: 'head-prepend' },
    ],
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  return {
    plugins: [react(), politicaDeSeguranca(env.VITE_API_URL || 'http://localhost:3000')],
    base: '/',
  }
})
