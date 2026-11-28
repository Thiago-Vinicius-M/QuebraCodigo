// Sidebar só com ícones. Ao passar o mouse (ou focar pelo teclado), ela se abre da esquerda para a direita
// POR CIMA da home, mostrando os nomes; ao sair da região, recolhe. A largura reservada para a sidebar no
// layout não muda, então a home nunca é empurrada.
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

export default function Sidebar({
  exiting,
  onProfileClick,
  onSettingsClick,
  onSair,
  onThemeToggle,
  themeLabel,
  themeIconSrc,
}) {
  return (
    <aside className={`sidebar slide-left${exiting ? " slide-right-out" : ""}`} aria-label="Menu">
      <Item icone="/img/home/editarPerfilLogo.svg" alt="" rotulo="Editar perfil" onClick={onProfileClick} />
      <Item icone="/img/home/homeLogo.svg" alt="" rotulo="Home" className="is-ativo" />
      <Item icone="/img/home/settingsLogo.svg" alt="" rotulo="Configuração" onClick={onSettingsClick} />
      <Item icone="/img/home/logoIA.svg" alt="" rotulo="Assistente interativo" href="/games/ia.html" externo />
      <Item icone={themeIconSrc} alt="" rotulo={themeLabel} onClick={onThemeToggle} />
      <Item icone="/img/home/sairLogo.svg" alt="" rotulo="Sair" href="/login.html" onClick={onSair} className="side-sair" />
    </aside>
  );
}
