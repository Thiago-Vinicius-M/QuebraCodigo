import { useCallback, useEffect, useRef, useState } from "react";

const SETA = "/img/games/sidebar-topbar/setaVoltar.png"; // mesma seta branca do "voltar para a Home" dos jogos e cursos
const LIMIAR_ARRASTE = 6; // px: abaixo disso é clique no card, acima é arrastar a fileira

/**
 * Fileira de cards (Jogos e Cursos da home) com rolagem lateral.
 * Desktop: setas acima da fileira (uma em cada ponta, só quando há o que rolar), rodinha do mouse rola para o lado
 * e dá para clicar e arrastar em qualquer ponto. Celular: o dedo arrasta (setas escondidas no CSS).
 */
export default function FileiraCards({ children, quantidade, rotulo }) {
  const ref = useRef(null);
  const arraste = useRef(null);
  const [setas, setSetas] = useState({ rolavel: false, esquerda: false, direita: false });
  const [arrastando, setArrastando] = useState(false);

  const atualizar = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const resto = el.scrollWidth - el.clientWidth - el.scrollLeft;
    const rolavel = el.scrollWidth - el.clientWidth > 2;
    setSetas((s) => (s.rolavel === rolavel && s.esquerda === el.scrollLeft > 2 && s.direita === resto > 2
      ? s : { rolavel, esquerda: el.scrollLeft > 2, direita: resto > 2 }));
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    atualizar();

    // Rodinha vertical vira rolagem lateral, só enquanto ainda há para onde rolar
    const naRodinha = (e) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 0) return;
      const indo = e.deltaY > 0 ? el.scrollLeft < max - 1 : el.scrollLeft > 1;
      if (!indo) return;
      e.preventDefault();
      el.scrollBy({ left: e.deltaY });
    };

    // Clicar e arrastar com o mouse (o toque já rola sozinho)
    const aoApertar = (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      arraste.current = { x: e.clientX, inicio: el.scrollLeft, moveu: false, id: e.pointerId };
    };
    const aoMover = (e) => {
      const a = arraste.current;
      if (!a || a.id !== e.pointerId) return;
      const dx = e.clientX - a.x;
      if (!a.moveu && Math.abs(dx) < LIMIAR_ARRASTE) return;
      if (!a.moveu) {
        a.moveu = true;
        setArrastando(true);
        el.setPointerCapture?.(e.pointerId);
      }
      el.scrollLeft = a.inicio - dx;
    };
    const aoSoltar = (e) => {
      const a = arraste.current;
      if (!a || a.id !== e.pointerId) return;
      arraste.current = null;
      if (!a.moveu) return;
      setArrastando(false);
      el.releasePointerCapture?.(e.pointerId);
      // O clique que vem depois de arrastar não abre o card
      const bloquear = (ev) => { ev.preventDefault(); ev.stopPropagation(); };
      el.addEventListener("click", bloquear, { capture: true, once: true });
      setTimeout(() => el.removeEventListener("click", bloquear, { capture: true }), 0);
    };
    // Imagem e link arrastáveis do navegador atrapalhariam o arraste
    const semArrasteNativo = (e) => e.preventDefault();

    el.addEventListener("wheel", naRodinha, { passive: false });
    el.addEventListener("scroll", atualizar, { passive: true });
    el.addEventListener("pointerdown", aoApertar);
    el.addEventListener("pointermove", aoMover);
    el.addEventListener("pointerup", aoSoltar);
    el.addEventListener("pointercancel", aoSoltar);
    el.addEventListener("dragstart", semArrasteNativo);
    window.addEventListener("resize", atualizar);
    // Zoom e modo compacto mudam a largura sem redimensionar a janela
    const observador = typeof ResizeObserver !== "undefined" ? new ResizeObserver(atualizar) : null;
    observador?.observe(el);
    return () => {
      observador?.disconnect();
      el.removeEventListener("wheel", naRodinha);
      el.removeEventListener("scroll", atualizar);
      el.removeEventListener("pointerdown", aoApertar);
      el.removeEventListener("pointermove", aoMover);
      el.removeEventListener("pointerup", aoSoltar);
      el.removeEventListener("pointercancel", aoSoltar);
      el.removeEventListener("dragstart", semArrasteNativo);
      window.removeEventListener("resize", atualizar);
    };
  }, [atualizar]);

  // Lista nova (vinda da API) muda a largura: recalcula as setas
  useEffect(() => { atualizar(); }, [quantidade, atualizar]);

  const rolar = (direcao) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: direcao * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <div className="fileira">
      {/* Setas só quando há itens escondidos (ex.: Jogos com 6 cabe inteiro e não mostra nada) */}
      {setas.rolavel && (
      <div className="fileira-setas">
        <button type="button" className="fileira-seta" disabled={!setas.esquerda} onClick={() => rolar(-1)}
          aria-label={`Ver ${rotulo} anteriores`}>
          <img src={SETA} alt="" draggable="false" />
        </button>
        <button type="button" className="fileira-seta direita" disabled={!setas.direita} onClick={() => rolar(1)}
          aria-label={`Ver mais ${rotulo}`}>
          <img src={SETA} alt="" draggable="false" />
        </button>
      </div>
      )}
      <div className={`cards-grid${arrastando ? " arrastando" : ""}`} ref={ref}>{children}</div>
    </div>
  );
}
