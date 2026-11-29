// Sidebar só com ícones. Ao passar o mouse (ou focar pelo teclado), ela se abre da esquerda para a direita
// POR CIMA da home, mostrando os nomes; ao sair da região, recolhe. A largura reservada para a sidebar no
// layout não muda, então a home nunca é empurrada.
// No celular (<= 768px) ela some e vira uma gaveta: os três traços no canto superior esquerdo abrem e fecham.
import { useEffect, useState } from "react";

function Item({ icone, alt, rotulo, onClick, href, externo, className = "" }) {
  const conteudo = (
    <>
      <img src={icone} alt={alt} />
      <span className="side-rotulo">{rotulo}</span>
    </>
  );
  if (href) {
    return (
      <a
        href={href}
        className={`side-item ${className}`}
        onClick={onClick}
        title={rotulo}
        {...(externo ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {conteudo}
      </a>
    );
  }
  return (
    <button type="button" className={`side-item ${className}`} onClick={onClick} title={rotulo}>
      {conteudo}
    </button>
  );
}

// Envolve a ação do item para fechar a gaveta do celular junto.
const fechando = (fechar, acao) => (e) => {
  fechar();
  acao?.(e);
};

export default function Sidebar({
  exiting,
  onProfileClick,
  onSettingsClick,
  onSair,
  onThemeToggle,
  themeLabel,
  themeIconSrc,
}) {
  const [aberta, setAberta] = useState(false);
  const fechar = () => setAberta(false);

  useEffect(() => {
    document.body.classList.toggle("home-menu-aberto", aberta);
    if (!aberta) return undefined;
    const naTecla = (e) => e.key === "Escape" && setAberta(false);
    document.addEventListener("keydown", naTecla);
    return () => document.removeEventListener("keydown", naTecla);
  }, [aberta]);

  return (
    <>
      <button
        type="button"
        className={`home-menu-btn${aberta ? " is-aberto" : ""}`}
        aria-label={aberta ? "Fechar menu" : "Abrir menu"}
        aria-expanded={aberta}
        aria-controls="home-sidebar"
        onClick={() => setAberta((a) => !a)}
      >
        <span />
        <span />
        <span />
      </button>
      <div className="home-menu-fundo" onClick={fechar} aria-hidden="true" />
      <aside id="home-sidebar" className={`sidebar slide-left${exiting ? " slide-right-out" : ""}`} aria-label="Menu">
        <Item icone="/img/home/editarPerfilLogo.svg" alt="" rotulo="Editar perfil" onClick={fechando(fechar, onProfileClick)} />
        <Item icone="/img/home/homeLogo.svg" alt="" rotulo="Home" className="is-ativo" onClick={fechar} />
        <Item icone="/img/home/settingsLogo.svg" alt="" rotulo="Configuração" onClick={fechando(fechar, onSettingsClick)} />
        <Item icone="/img/home/logoIA.svg" alt="" rotulo="Assistente interativo" href="/games/ia.html" externo onClick={fechar} />
        <Item icone={themeIconSrc} alt="" rotulo={themeLabel} onClick={onThemeToggle} />
        <Item icone="/img/home/sairLogo.svg" alt="" rotulo="Sair" href="/login.html" onClick={fechando(fechar, onSair)} className="side-sair" />
      </aside>
    </>
  );
}
