// Logotipo com as versões para o modo claro e o escuro; o CSS (index.css)
// mostra a versão do tema ativo.
export default function LogoChronetec({ alt = 'Chronetec' }) {
  const base = import.meta.env.BASE_URL;
  return (
    <>
      <img className="logo-claro" src={`${base}chronetec-logo.svg`} alt={alt} />
      <img className="logo-escuro" src={`${base}chronetec-logo-dark.svg`} alt={alt} />
    </>
  );
}
