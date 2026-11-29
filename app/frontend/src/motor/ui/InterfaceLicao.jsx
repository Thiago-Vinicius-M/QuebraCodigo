import { useEffect, useRef, useState } from "react";
import { UI, eventos } from "../eventos.js";
import { LARGURA_TELA } from "../constantes.js";
import Dialogo from "./Dialogo.jsx";
import Terminal from "./Terminal.jsx";
import MenuPausa from "./MenuPausa.jsx";
import { useEvento } from "./useEvento.js";
import { Pointer } from "lucide-react";
import "./licao.css";
import "./licao-retrato.css";
import { emRetrato } from "../sistemas/telaRetrato.js";

// Acompanha o retângulo do canvas na página (o Phaser usa Scale.FIT, com faixas nas bordas). A interface usa a
// unidade --u = 1 px lógico do jogo, então tudo escala junto com o canvas.
function useRetanguloDoJogo(jogo) {
  const [ret, setRet] = useState(null);
  useEffect(() => {
    let observador;
    const medir = () => {
      const r = jogo.canvas?.getBoundingClientRect();
      if (r) setRet({ left: r.left, top: r.top, width: r.width, height: r.height });
    };
    const ligar = () => {
      medir();
      observador = new ResizeObserver(medir);
      observador.observe(jogo.canvas);
      window.addEventListener("resize", medir);
    };
    if (jogo.isBooted) ligar();
    else jogo.events.once("ready", ligar);
    return () => {
      observador?.disconnect();
      window.removeEventListener("resize", medir);
    };
  }, [jogo]);
  return ret;
}

export default function InterfaceLicao({ jogo }) {
  const ret = useRetanguloDoJogo(jogo);
  const [titulo, setTitulo] = useState(null);
  const [conceito, setConceito] = useState(null);
  const [fim, setFim] = useState(null);
  const [pausado, setPausado] = useState(false);
  const [escolha, setEscolha] = useState(null);
  const [aviso, setAviso] = useState(null);
  const avancarFala = useRef(null);

  useEvento(UI.titulo, setTitulo);
  useEvento(UI.conceito, setConceito);
  useEvento(UI.fim, setFim);
  useEvento(UI.escolha, setEscolha);
  useEvento(UI.aviso, setAviso);

  const escolher = (i) => {
    setEscolha(null);
    eventos.emit(UI.escolhaOk, i);
  };

  const fecharTitulo = () => {
    setTitulo(null);
    eventos.emit(UI.tituloOk);
  };
  const fecharConceito = () => {
    setConceito(null);
    eventos.emit(UI.conceitoOk);
  };
  const reiniciar = () => {
    setFim(null);
    eventos.emit(UI.reiniciar);
  };

  // A cartela do ato some sozinha.
  useEffect(() => {
    if (!titulo) return undefined;
    const t = setTimeout(fecharTitulo, 2800);
    return () => clearTimeout(t);
  }, [titulo]);

  // Espaço ou Enter avançam o que estiver esperando o aluno (cartão, cartela ou fala).
  useEffect(() => {
    const tecla = (e) => {
      if (e.key !== " " && e.key !== "Enter") return;
      if (pausado) return; // o menu de pausa trata as próprias teclas
      if (e.target instanceof HTMLButtonElement) return; // o próprio botão já trata
      if (conceito) fecharConceito();
      else if (titulo) fecharTitulo();
      else if (avancarFala.current) avancarFala.current();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [conceito, titulo, pausado]);

  if (!ret) return null;
  // Celular em pé: a interface cobre a tela toda (painel embaixo do jogo) e usa uma unidade fixa de celular
  // (--u = 1,6px: texto do diálogo com 16px); --jogo-h é onde o jogo termina e o painel começa.
  const estilo = emRetrato()
    ? { left: 0, top: 0, width: "100vw", height: "100%", "--u": "1.6px", "--jogo-h": `${ret.top + ret.height}px` }
    : { left: ret.left, top: ret.top, width: ret.width, height: ret.height, "--u": `${ret.width / LARGURA_TELA}px` };

  return (
    <div className="licao-ui" style={estilo}>
      <Terminal />
      <Dialogo registrarAvanco={(f) => (avancarFala.current = f)} />

      {titulo && (
        <div className="licao-cartela" onClick={fecharTitulo}>
          <div className="licao-cartela-ato">{titulo.ato}</div>
          <div className="licao-cartela-nome">{titulo.nome}</div>
        </div>
      )}

      {aviso && (
        <div className="licao-aviso" role="status">
          <Pointer className="licao-aviso-icone" size="1em" aria-hidden="true" />
          {aviso}
        </div>
      )}

      {escolha && (
        <div className="licao-veu">
          <div className="licao-cartao licao-cartao-escolha" role="dialog" aria-label={escolha.titulo}>
            {escolha.rotulo && <div className="licao-cartao-rotulo">{escolha.rotulo}</div>}
            <div className="licao-cartao-titulo">{escolha.titulo}</div>
            {escolha.texto && <p>{escolha.texto}</p>}
            <div className="licao-pausa-opcoes">
              {escolha.opcoes.map((o, i) => (
                <button
                  key={o.rotulo}
                  type="button"
                  className={`licao-botao${o.secundaria ? " licao-botao-secundario" : ""}`}
                  onClick={() => escolher(i)}
                  autoFocus={i === 0}
                >
                  {o.rotulo}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {conceito && (
        <div className="licao-veu">
          <div className="licao-cartao">
            <div className="licao-cartao-rotulo">CONCEITO</div>
            <div className="licao-cartao-titulo">{conceito.titulo}</div>
            <p>{conceito.texto}</p>
            <button className="licao-botao" onClick={fecharConceito} autoFocus>
              Continuar
            </button>
          </div>
        </div>
      )}

      {fim && (
        <div className="licao-veu">
          <div className="licao-cartao licao-cartao-fim">
            <div className="licao-cartao-titulo">{fim.titulo}</div>
            <p>{fim.texto}</p>
            {fim.conceitos?.length > 0 && (
              <ul className="licao-resumo">
                {fim.conceitos.map((c) => (
                  <li key={c.titulo}>
                    <strong>{c.titulo}:</strong> {c.texto}
                  </li>
                ))}
              </ul>
            )}
            <div className="licao-pausa-opcoes">
              <button
                type="button"
                className="licao-botao"
                onClick={() => window.location.assign("/games/verdadeiro-falso/verdadeiro-falso.html?missao=2")}
                autoFocus
              >
                Avançar para a Lição 2
              </button>
              <button type="button" className="licao-botao licao-botao-secundario" onClick={() => window.location.assign("/")}>
                Voltar ao menu
              </button>
              <button type="button" className="licao-botao licao-botao-secundario" onClick={reiniciar}>
                Ver de novo
              </button>
            </div>
          </div>
        </div>
      )}

      <MenuPausa jogo={jogo} pausado={pausado} setPausado={setPausado} />
    </div>
  );
}
