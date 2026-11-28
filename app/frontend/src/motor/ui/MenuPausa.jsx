import { useEffect, useRef } from "react";

// Pausa a lição: congela as cenas ativas do Phaser (animações, tweens, temporizadores do roteiro) e mostra o menu.
// Abre pelo botão no canto ou pela tecla Esc; Esc de novo continua.
export default function MenuPausa({ jogo, pausado, setPausado }) {
  const cenasPausadas = useRef([]);

  useEffect(() => {
    if (pausado) {
      cenasPausadas.current = jogo.scene.getScenes(true);
      cenasPausadas.current.forEach((c) => c.sys.pause()); // imediato; scene.pause() espera o próximo quadro
    } else {
      cenasPausadas.current.forEach((c) => c.sys.isPaused() && c.sys.resume());
      cenasPausadas.current = [];
    }
  }, [pausado, jogo]);

  useEffect(() => {
    const tecla = (e) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      setPausado((p) => !p);
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [setPausado]);

  return (
    <>
      <button
        type="button"
        className="licao-pausa-botao"
        aria-label="Pausar"
        title="Pausar (Esc)"
        onClick={() => setPausado(true)}
      >
        <i />
        <i />
      </button>

      {pausado && (
        <div className="licao-veu licao-veu-pausa">
          <div className="licao-cartao licao-cartao-pausa" role="dialog" aria-label="Jogo pausado">
            <div className="licao-cartao-rotulo">PAUSA</div>
            <div className="licao-cartao-titulo">Jogo pausado</div>
            <div className="licao-pausa-opcoes">
              <button type="button" className="licao-botao" onClick={() => setPausado(false)} autoFocus>
                Continuar
              </button>
              <button type="button" className="licao-botao licao-botao-secundario" onClick={() => window.location.assign("/")}>
                Voltar para a home
              </button>
            </div>
            <p className="licao-pausa-aviso">Ao voltar para a home, a lição recomeça do início na próxima vez.</p>
          </div>
        </div>
      )}
    </>
  );
}
