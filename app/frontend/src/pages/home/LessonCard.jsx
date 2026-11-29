import { useEffect, useState } from "react";
import { getMissoes, iniciarMissao } from "../../lib/api.js";
import { Check, Lock, Play, RotateCcw } from "lucide-react";

// Card principal da home: trilha de missões. Nós ligados por uma linha que "acende" conforme o aluno conclui;
// o nó selecionado mostra título, resumo, recompensa e o botão. Progressão vem do servidor (/api/missoes):
// a lição N só abre depois da N-1, e lições concluídas podem ser refeitas.

// Cor por tema (variável --tema no CSS)
const CORES_TEMA = { "Instruções": "#00eaff", "Lógica": "#b28cff", "Em breve": "#ff7ad9" };

// Valor de "selecionada" para a bolinha "em breve"
const EM_BREVE = "em-breve";

// Nós "em breve" no fim da trilha, para mostrar que vem mais por aí
const PROXIMAS = 1;

// Arte de cada lição (pixel art dos próprios sprites do jogo), à esquerda do card
function Arte({ numero }) {
  if (numero === 1)
    return (
      <div className="trilha-arte trilha-arte-lab" role="img" aria-label="Lito e Byte no laboratório">
        <div className="trilha-arte-cena">
          <span className="arte-lito" />
          <span className="arte-byte" />
        </div>
      </div>
    );
  if (numero === 2)
    return (
      <div className="trilha-arte trilha-arte-vf" role="img" aria-label="Verdadeiro ou falso">
        <b>V</b>
        <i>F</i>
      </div>
    );
  return (
    <div className="trilha-arte trilha-arte-breve" aria-hidden="true">
      <span>?</span>
    </div>
  );
}

export default function LessonCard({ exiting, goTo }) {
  const [trilha, setTrilha] = useState(null);
  const [selecionada, setSelecionada] = useState(null);
  const [erro, setErro] = useState("");
  const [abrindo, setAbrindo] = useState(false);

  useEffect(() => {
    getMissoes()
      .then((t) => {
        setTrilha(t);
        setSelecionada(t.atual);
      })
      .catch((e) => setErro(e.status === 401 ? "login" : "Não foi possível carregar suas lições agora."));
  }, []);

  const exitCls = exiting ? " fade-out" : "";

  if (!trilha) {
    return (
      <section className={`welcome-section trilha fade-in${exitCls}`}>
        <div className="trilha-vazia">
          <h2>Trilha de lições</h2>
          <p>
            {erro === "login"
              ? "Entre na sua conta para começar a trilha e salvar o seu progresso."
              : erro || "Carregando suas lições..."}
          </p>
          {erro === "login" && (
            <button type="button" className="trilha-cta" onClick={() => goTo("/login.html")}>
              <Play size="1em" aria-hidden="true" style={{ verticalAlign: "-0.125em" }} fill="currentColor" /> Entrar
            </button>
          )}
        </div>
      </section>
    );
  }

  const missoes = trilha.missoes;
  // Bolinha "em breve" selecionada: card mostra um aviso de próximas lições, sem progresso nem botão ativo.
  const emBreve = selecionada === EM_BREVE;
  const m = emBreve
    ? {
        numero: missoes.length + 1,
        tema: "Em breve",
        titulo: "Em breve",
        resumo: "Novas lições estão sendo preparadas.",
        descricao: "O Lito e o Byte ainda têm muito para aprender juntos. Conclua as lições disponíveis e volte logo para continuar a aventura!",
        desbloqueada: false,
        emBreve: true,
      }
    : missoes.find((x) => x.numero === selecionada) || missoes[0];
  const cor = CORES_TEMA[m.tema] || "#00eaff";
  const concluida = m.conclusoes > 0;
  const percentual = m.status === "COMPLETED" ? 100 : m.percentual;
  // Lições em etapas mostram "1/3 atos" ou "2/7 fases"; as demais, a porcentagem.
  const progressoTexto =
    m.etapas > 0 ? `${Math.floor((percentual * m.etapas) / 100)}/${m.etapas} ${m.nomeEtapas || "etapas"}` : `${percentual}%`;

  let rotulo;
  if (emBreve) rotulo = "Em breve";
  else if (!m.desbloqueada) rotulo = <><Lock size="1em" aria-hidden="true" style={{ verticalAlign: "-0.125em" }} /> Conclua a lição {m.numero - 1}</>;
  else if (m.status === "NOT_STARTED") rotulo = <><Play size="1em" aria-hidden="true" style={{ verticalAlign: "-0.125em" }} fill="currentColor" /> Iniciar lição</>;
  else if (m.status === "IN_PROGRESS") rotulo = <><Play size="1em" aria-hidden="true" style={{ verticalAlign: "-0.125em" }} fill="currentColor" /> Continuar</>;
  else rotulo = <><RotateCcw size="1em" aria-hidden="true" style={{ verticalAlign: "-0.125em" }} /> Refazer lição</>;

  async function handleAbrir() {
    if (!m.desbloqueada || abrindo) return;
    setAbrindo(true);
    try {
      await iniciarMissao(m.numero);
      goTo(m.href);
    } catch (e) {
      setErro(e.message);
      setAbrindo(false);
    }
  }

  return (
    <section className={`welcome-section trilha fade-in${exitCls}`} style={{ "--tema": cor }}>
      <div className="trilha-corpo zoom-blur delay-1">
        <Arte numero={emBreve ? 0 : m.numero} />
        <div className="trilha-info">
          <span className="trilha-tag">{emBreve ? "Próximas lições" : `Lição ${m.numero} · ${m.tema}`}</span>
          <h2 className="trilha-titulo">{m.titulo}</h2>
          <p className="trilha-resumo">{m.resumo}</p>
          <p className="trilha-descricao">{m.descricao}</p>
          {erro && erro !== "login" && <p className="lesson-error">{erro}</p>}
        </div>
      </div>

      <div className="trilha-rodape zoom-blur delay-2">
        <nav className="trilha-pontinhos" aria-label="Escolher lição">
          {missoes.map((x) => (
            <button
              key={x.numero}
              type="button"
              className={`trilha-ponto${x.numero === m.numero ? " is-atual" : ""}${x.conclusoes > 0 ? " is-feita" : ""}${x.desbloqueada ? "" : " is-bloqueada"}`}
              style={{ "--tema": CORES_TEMA[x.tema] || "#00eaff" }}
              onClick={() => setSelecionada(x.numero)}
              title={`Lição ${x.numero} · ${x.titulo}${x.desbloqueada ? "" : " (bloqueada)"}`}
              aria-label={`Lição ${x.numero}`}
              aria-current={x.numero === m.numero ? "step" : undefined}
            />
          ))}
          {Array.from({ length: PROXIMAS }, (_, i) => (
            <button
              key={`em-breve-${i}`}
              type="button"
              className={`trilha-ponto is-breve${emBreve ? " is-atual" : ""}`}
              style={{ "--tema": CORES_TEMA["Em breve"] }}
              onClick={() => setSelecionada(EM_BREVE)}
              title="Em breve"
              aria-label="Em breve"
              aria-current={emBreve ? "step" : undefined}
            />
          ))}
        </nav>

        <div className="trilha-acao">
          <div className="trilha-status">
            {emBreve ? (
              <span className="trilha-pct">Novidades a caminho</span>
            ) : m.status === "COMPLETED" ? (
              <span className="trilha-concluida"><Check size="1em" aria-hidden="true" style={{ verticalAlign: "-0.125em" }} strokeWidth={3} /> Concluída · +{m.pontos} pts ganhos</span>
            ) : (
              <>
                <span className="trilha-pontos">{concluida ? "Refazendo" : `+${m.pontos} pts`}</span>
                <div className="trilha-barra" aria-label={`Progresso ${percentual}%`}>
                  <div style={{ width: `${percentual}%` }} />
                </div>
                <span className="trilha-pct">{progressoTexto}</span>
              </>
            )}
          </div>
          <button
            type="button"
            className={`trilha-cta${exiting ? " zoom-out" : ""}`}
            disabled={!m.desbloqueada || abrindo}
            onClick={handleAbrir}
          >
            {rotulo}
          </button>
        </div>
      </div>
    </section>
  );
}
