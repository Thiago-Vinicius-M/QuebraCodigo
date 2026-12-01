import { useEffect, useRef, useState } from "react";
import { UI, eventos } from "../eventos.js";
import { useEvento } from "./useEvento.js";
import { ChevronDown, ChevronUp, Play } from "lucide-react";

// Terminal de emergência do Byte, encaixado na lateral: o aluno monta o programa com peças, aperta EXECUTAR e
// acompanha a linha acesa enquanto o Byte age no mapa. Sem digitação livre nesta lição (ver roteiro).

// Texto de código com realce: objeto em ciano, método em branco, número em laranja, nome em roxo.
// rotulo: "robo.andar", "braco.pegar" (com parâmetro) ou "braco.desligar(chaveGeral)" (argumento fixo).
function Codigo({ rotulo, valor, parametro }) {
  const [, objeto, metodo, fixo] = rotulo.match(/^(\w+)\.(\w+)(?:\((.*)\))?$/) ?? [null, "", rotulo, ""];
  let argumento = null;
  if (parametro) {
    const classe = parametro.tipo === "numero" ? "cod-num" : "cod-nome";
    argumento = valor != null ? <span className={classe}>{valor}</span> : <span className="cod-vazio">_</span>;
  } else if (fixo) {
    argumento = <span className="cod-nome">{fixo}</span>;
  }
  return (
    <span className="cod">
      <span className="cod-obj">{objeto}</span>
      <span className="cod-pont">.</span>
      <span className="cod-met">{metodo}</span>
      <span className="cod-pont">(</span>
      {argumento}
      <span className="cod-pont">)</span>
    </span>
  );
}

// Valores possíveis do parâmetro: números (1..n) ou nomes (opções).
function valoresDo(parametro) {
  if (parametro.tipo === "numero") return Array.from({ length: parametro.max - parametro.min + 1 }, (_, k) => parametro.min + k);
  return parametro.opcoes;
}

export default function Terminal() {
  const [estado, setEstado] = useState(null); // dados de abertura + programa, modo, linha atual e saídas

  useEvento(UI.terminalAbrir, (dados) =>
    setEstado({ ...dados, programa: dados.programa ?? [], modo: dados.modo ?? "editando", linha: null, saidas: [] }),
  );
  // Clique num bloco do mapa: vira o valor da última linha que pede um bloco.
  useEvento(UI.terminalBloco, (rotulo) =>
    setEstado((e) => {
      if (!e || e.modo !== "editando") return e;
      const tipo = (l) => e.pecas.find((p) => p.id === l.peca)?.parametro?.tipo;
      const i = e.programa.map((l) => (["bloco", "numero"].includes(tipo(l)) ? 1 : 0)).lastIndexOf(1);
      if (i < 0) return e;
      return { ...e, programa: e.programa.map((l, j) => (j === i ? { ...l, valor: rotulo } : l)) };
    }),
  );
  useEvento(UI.terminalLinha, (linha) => setEstado((e) => e && { ...e, linha }));
  useEvento(UI.terminalSaida, (saida) => setEstado((e) => e && { ...e, saidas: [...e.saidas, saida].slice(-3) }));
  useEvento(UI.terminalFechar, () => setEstado(null));
  useEvento(UI.terminalRecolher, (recolhido) => setEstado((e) => e && { ...e, recolhido }));
  // Código gerado pelo pen drive: substitui a vista do programa (só leitura) e acompanha a linha acesa.
  useEvento(UI.terminalGerado, (geradas) => setEstado((e) => e && { ...e, geradas }));
  const linhaAtual = useRef(null);
  useEffect(() => {
    linhaAtual.current?.scrollIntoView({ block: "center" });
  }, [estado?.linha, estado?.geradas]);
  // Com a lista cheia (ela rola no desktop), o comando recém-acrescentado aparece no fim: rola até ele
  const listaPrograma = useRef(null);
  const totalLinhas = estado?.programa?.length ?? 0;
  const ultimoTotal = useRef(totalLinhas);
  useEffect(() => {
    const lista = listaPrograma.current;
    if (lista && totalLinhas > ultimoTotal.current) lista.scrollTop = lista.scrollHeight;
    ultimoTotal.current = totalLinhas;
  }, [totalLinhas]);

  if (!estado) return null;
  const { titulo, pecas, maxLinhas, programa, modo, linha, saidas, mensagem, dica, geradas } = estado;
  const editando = modo === "editando";
  const pecaPorId = Object.fromEntries(pecas.map((p) => [p.id, p]));

  const mudar = (programaNovo) => setEstado((e) => ({ ...e, programa: programaNovo }));
  const adicionar = (peca) => {
    const linhaNova = { peca: peca.id, valor: null };
    eventos.emit(UI.terminalPeca, peca.id);
    mudar(programa.length >= maxLinhas ? [...programa.slice(0, maxLinhas - 1), linhaNova] : [...programa, linhaNova]);
  };
  const definirValor = (i, valor) => mudar(programa.map((l, j) => (j === i ? { ...l, valor } : l)));
  const remover = (i) => mudar(programa.filter((_, j) => j !== i));
  const mover = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= programa.length) return;
    const novo = [...programa];
    [novo[i], novo[j]] = [novo[j], novo[i]];
    mudar(novo);
  };
  const reordenavel = maxLinhas > 1;

  const completo = programa.length > 0 && programa.every((l) => !pecaPorId[l.peca].parametro || l.valor != null);
  const executar = () => {
    if (!completo || !editando) return;
    setEstado((e) => ({ ...e, modo: "executando", saidas: [] }));
    eventos.emit(UI.terminalExecutar, programa);
  };

  return (
    <div className={`licao-terminal ${editando ? "" : "licao-terminal-rodando"} ${estado.recolhido ? "licao-terminal-recolhido" : ""}`}>
      <div className="licao-terminal-barra">
        <span>{titulo}</span>
        <span className="licao-terminal-luzes">
          <i /> <i /> <i />
        </span>
      </div>

      {geradas && (
        <div className="licao-gerado">
          <div className="licao-gerado-topo">
            // pen drive: {geradas.length} linhas geradas{linha != null && ` · linha ${linha + 1}`}
          </div>
          <div className="licao-gerado-lista">
            {geradas.map((texto, i) => (
              <div
                key={i}
                ref={i === linha ? linhaAtual : null}
                className={`licao-gerado-linha ${i === linha ? "licao-linha-atual" : ""} ${linha != null && i < linha ? "licao-gerado-feita" : ""}`}
              >
                <span className="licao-linha-num">{i + 1}</span> {texto}
              </div>
            ))}
          </div>
          <div className="licao-gerado-resumo">
            1 linha escrita por você · <strong>{geradas.length}</strong> executadas pelo Byte
          </div>
        </div>
      )}

      <div className="licao-terminal-programa" ref={listaPrograma} style={geradas ? { display: "none" } : undefined}>
        {programa.length === 0 && <div className="licao-terminal-vazio">programa vazio</div>}
        {programa.map((l, i) => {
          const peca = pecaPorId[l.peca];
          const p = peca.parametro;
          return (
            <div key={i} className={`licao-linha ${linha === i ? "licao-linha-atual" : ""}`}>
              <span className="licao-linha-num">{i + 1}</span>
              <span className="licao-linha-cod">
                {linha === i && <span className="licao-linha-marca">&gt; </span>}
                <Codigo rotulo={peca.rotulo} valor={l.valor} parametro={p} />
              </span>
              {linha === i && <span className="licao-linha-exec">executando</span>}
              {editando && reordenavel && (
                <span className="licao-linha-ordem">
                  <button onClick={() => mover(i, -1)} disabled={i === 0} title="Subir a linha" aria-label="Subir a linha"><ChevronUp size="1em" strokeWidth={3} aria-hidden="true" /></button>
                  <button onClick={() => mover(i, 1)} disabled={i === programa.length - 1} title="Descer a linha" aria-label="Descer a linha"><ChevronDown size="1em" strokeWidth={3} aria-hidden="true" /></button>
                </span>
              )}
              {editando && (
                <button className="licao-linha-remover" onClick={() => remover(i)} title="Tirar a linha">
                  ×
                </button>
              )}
              {editando && p?.tipo === "bloco" && (
                <div className="licao-valores">
                  <input
                    className={`licao-bloco-input ${dica?.peca === l.peca && dica?.valor && l.valor !== dica.valor ? "licao-dica" : ""}`}
                    value={l.valor ?? ""}
                    placeholder={dica?.peca === l.peca && dica?.valor ? dica.valor : "ex.: D4"}
                    maxLength={4}
                    autoFocus
                    onChange={(ev) => definirValor(i, ev.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") || null)}
                    onKeyDown={(ev) => ev.key === "Enter" && executar()}
                  />
                  <span className="licao-bloco-ou">ou toque num bloco do mapa</span>
                </div>
              )}
              {editando && p && p.tipo !== "bloco" && (
                <div className="licao-valores">
                  {valoresDo(p).map((v) => (
                    <button
                      key={v}
                      className={`licao-valor ${p.tipo !== "numero" ? "licao-valor-nome" : ""} ${l.valor === v ? "licao-valor-ativo" : ""} ${dica?.peca === l.peca && dica?.valor === v ? "licao-dica" : ""}`}
                      onClick={() => definirValor(i, v)}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {saidas.length > 0 && (
        <div className="licao-saidas">
          {saidas.map((s, i) => (
            <div key={i} className={`licao-saida licao-saida-${s.tipo}`}>
              {s.texto}
            </div>
          ))}
        </div>
      )}

      {modo === "livre" && mensagem && <div className="licao-terminal-msg">{mensagem}</div>}
      {editando && (
        <>
          {mensagem && <div className="licao-terminal-msg">{mensagem}</div>}
          <div className="licao-pecas">
            {pecas.filter((peca) => !estado.usoUnico || !programa.some((l) => l.peca === peca.id)).map((peca) => (
              <button
                key={peca.id}
                className={`licao-peca ${dica?.peca === peca.id && !programa.some((l) => l.peca === peca.id) ? "licao-dica" : ""}`}
                onClick={() => adicionar(peca)}
              >
                <Codigo rotulo={peca.rotulo} parametro={peca.parametro} />
              </button>
            ))}
          </div>
          <button className="licao-botao licao-executar" disabled={!completo} onClick={executar}>
            EXECUTAR <Play size="0.9em" fill="currentColor" aria-hidden="true" style={{ verticalAlign: "-0.1em" }} />
          </button>
        </>
      )}
    </div>
  );
}
