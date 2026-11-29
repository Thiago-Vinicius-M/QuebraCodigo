// Lição 2 · Lógica — aberta pela trilha da home com ?missao=2.
// Cada fase abre com um cartão de conceito (explicação + exemplo resolvido) e depois faz
// PERGUNTAS_POR_FASE exercícios daquele conceito; passa quem acertar ACERTOS_PARA_PASSAR.
// Tipos de exercício: "vf" (verdadeiro ou falso), "byte" (o Byte responde e o aluno diz se ele
// acertou; gerado a partir de um "vf") e "escolha" (escolher a opção certa).
// Os erros voltam no fim da rodada para uma segunda chance (sem contar nota).
// Conteúdo em licao/fase-N.json. Checkpoint: a fase em que o aluno está fica no percentual da
// missão 2 no servidor (fase k concluída = ceil(k*100/7)%), igual à lição 1.
(function () {
    const missao = window.Achievements && typeof Achievements.mission === "function" ? Achievements.mission() : null;
    if (!missao || missao.numero !== 2) return;

    const TOTAL_FASES = 7;
    const PERGUNTAS_POR_FASE = 5;
    const ACERTOS_PARA_PASSAR = 4;
    const CHANCE_BYTE = 0.25; // fração dos "vf" que viram "o Byte acertou?"

    const ELOGIOS = ["Mandou bem!", "Isso aí!", "Perfeito!", "Lógica afiada!", "Certinho!", "Você é uma máquina lógica!"];
    const CONSOLOS = ["Quase!", "Não foi dessa vez.", "Opa, essa enganou!", "Quase lá!"];
    const KICKER = {
        vf: "Verdadeiro ou falso?",
        byte: "Eu respondi esta. Será que acertei?",
        escolha: "Escolha a resposta certa:",
    };

    const $ = (id) => document.getElementById(id);
    const el = {
        faseStat: $("lcFaseStat"), som: $("lcSom"), trilha: $("lcTrilha"),
        cartao: $("lcCartao"), cartaoNum: $("lcCartaoNum"), cartaoTitulo: $("lcCartaoTitulo"),
        conceito: $("lcConceito"), exemploQ: $("lcExemploQ"), exemploSelo: $("lcExemploSelo"),
        exemploPorque: $("lcExemploPorque"), comecar: $("lcComecar"),
        quiz: $("lcQuiz"), rever: $("lcRever"), barra: $("lcBarra"), combo: $("lcCombo"),
        kicker: $("lcKicker"), q: $("lcQ"), opcoes: $("lcOpcoes"),
        folha: $("lcFolha"), folhaTitulo: $("lcFolhaTitulo"), folhaTexto: $("lcFolhaTexto"), folhaIcone: $("lcFolhaIcone"),
        menu: $("lcMenu"), sair: $("lcSair"), sairTexto: $("lcSairTexto"), sairFica: $("lcSairFica"), sairVai: $("lcSairVai"), continuar: $("lcContinuar"),
        fim: $("lcFim"), estrelas: $("lcEstrelas"), fimTitulo: $("lcFimTitulo"), fimTexto: $("lcFimTexto"),
        stats: $("lcStats"), fimRever: $("lcFimRever"), fimAcao: $("lcFimAcao"),
    };

    document.body.classList.add("vf-modo-licao");
    document.title = "Lição 2 · Lógica";
    const titulo = document.querySelector(".game-title");
    if (titulo) titulo.textContent = "Lógica";

    const fases = [];       // conteúdo carregado (índice 0 = fase 1)
    const filas = [];       // exercícios embaralhados ainda não usados, por fase
    let fase = 0;           // fase atual (0-based)
    let rodada = [];        // exercícios da rodada
    let respostas = [];     // acertou? por exercício que conta nota
    let revisao = [];       // exercícios errados que voltam no fim
    let emRevisao = false;
    let item = null;        // exercício na tela
    let respondido = false;
    let revendoNoQuiz = false;
    let combo = 0, maiorCombo = 0, inicioRodada = 0;
    // Rejogar: quem já zerou a lição pode abrir qualquer fase pela trilha; antes disso, as fases já alcançadas.
    let jaConcluida = false;
    let faseMaxima = 0;

    const pctDaFase = (concluidas) => (concluidas <= 0 ? 0 : Math.ceil((concluidas * 100) / TOTAL_FASES));
    const faseDoPct = (pct) => Math.min(TOTAL_FASES - 1, Math.floor((pct * TOTAL_FASES) / 100));
    const sorte = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const vfTexto = (v) => (v ? "Verdadeiro" : "Falso");

    function embaralhar(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    /** Próximos n exercícios da fase, sem repetir até esgotar o banco (e nunca dois iguais na rodada). */
    function sortear(i, n) {
        const escolhidas = [];
        while (escolhidas.length < n) {
            if (!filas[i] || filas[i].length === 0) {
                filas[i] = embaralhar(fases[i].afirmacoes.filter((a) => !escolhidas.includes(a)));
                if (filas[i].length === 0) break;
            }
            escolhidas.push(filas[i].shift());
        }
        return escolhidas.map(preparar);
    }

    /** Normaliza um exercício do JSON; parte dos "vf" vira "o Byte acertou?". */
    function preparar(x) {
        if (x.tipo === "escolha") return { tipo: "escolha", q: x.q, opcoes: x.opcoes, a: x.a, e: x.e };
        if (Math.random() < CHANCE_BYTE) {
            const disse = Math.random() < 0.5;
            return { tipo: "byte", q: x.q, disse, a: disse === x.a, certa: x.a, e: x.e };
        }
        return { tipo: "vf", q: x.q, a: x.a, e: x.e };
    }

    // ---------- Som (Web Audio, sem arquivos) ----------
    let somLigado = localStorage.getItem("qc:som") !== "0";
    let audio = null;
    function tocar(notas, tipo = "sine", dur = 0.12) {
        if (!somLigado) return;
        try {
            audio = audio || new (window.AudioContext || window.webkitAudioContext)();
            let t = audio.currentTime;
            notas.forEach((f) => {
                const o = audio.createOscillator(), g = audio.createGain();
                o.type = tipo;
                o.frequency.value = f;
                g.gain.setValueAtTime(0.0001, t);
                g.gain.exponentialRampToValueAtTime(0.18, t + 0.015);
                g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
                o.connect(g).connect(audio.destination);
                o.start(t);
                o.stop(t + dur + 0.02);
                t += dur * 0.8;
            });
        } catch { /* sem áudio */ }
    }
    const SONS = {
        acerto: () => tocar([660, 990]),
        combo: () => tocar([660, 880, 1175]),
        erro: () => tocar([233, 175], "triangle", 0.18),
        fase: () => tocar([523, 659, 784, 1047], "triangle", 0.16),
        reprovou: () => tocar([392, 330, 262], "triangle", 0.2),
    };
    function renderSom() {
        el.som.replaceChildren(QCIcone.el(somLigado ? "volume-2" : "volume-x"));
        el.som.setAttribute("aria-label", somLigado ? "Desligar o som" : "Ligar o som");
    }
    el.som.onclick = () => {
        somLigado = !somLigado;
        try { localStorage.setItem("qc:som", somLigado ? "1" : "0"); } catch { /* ignora */ }
        renderSom();
    };
    renderSom();

    // ---------- Animações ----------
    const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let trocando = Promise.resolve();
    function animar(no, classe) {
        if (!no || reduzir) return;
        no.classList.remove(classe);
        void no.offsetWidth; // reinicia a animação
        no.classList.add(classe);
    }
    /** A seção visível sai (lc-sai) e a nova entra (lc-entra). */
    function mostrar(secao) {
        const alvo = { cartao: el.cartao, quiz: el.quiz, fim: el.fim }[secao];
        const visivel = [el.cartao, el.quiz, el.fim].find((s) => !s.hidden);
        if (secao !== "quiz") fecharFolha();
        trocando = trocando.then(async () => {
            if (visivel && visivel !== alvo && !reduzir) {
                visivel.classList.remove("lc-entra");
                visivel.classList.add("lc-sai");
                await new Promise((r) => setTimeout(r, 220));
                visivel.classList.remove("lc-sai");
            }
            el.cartao.hidden = secao !== "cartao";
            el.quiz.hidden = secao !== "quiz";
            el.fim.hidden = secao !== "fim";
            if (visivel !== alvo) animar(alvo, "lc-entra");
        });
        return trocando;
    }
    // ---------- Byte (SVG desenhado aqui, com expressões nos olhos) ----------
    const OLHO = (x, y = 38, h = 15) => '<rect class="olho" x="' + (x - 5) + '" y="' + y + '" width="10" height="' + h + '" rx="5"/>';
    const ESTRELA = (x) => '<path d="M' + x + ' 37l3 6.5 7 .8-5.2 4.7 1.5 7-6.3-3.6-6.3 3.6 1.5-7-5.2-4.7 7-.8z"/>';
    const CORACAO = (x) => '<path d="M' + x + ' 54c-9-6-11-10-9-13.5 2-3 6-2.5 9 .8 3-3.3 7-3.8 9-.8 2 3.5 0 7.5-9 13.5z"/>';
    const CARAS = {
        normal: OLHO(38) + OLHO(62) + '<path class="boca" d="M44 60h12"/>',
        feliz: '<path class="traco" d="M31 48q7-10 14 0M55 48q7-10 14 0"/><path class="boca" d="M41 57q9 8 18 0"/>',
        estrela: '<g class="cheio">' + ESTRELA(38) + ESTRELA(62) + '</g><path class="boca" d="M42 59q8 6 16 0"/>',
        coracao: '<g class="cheio rosa">' + CORACAO(38) + CORACAO(62) + '</g><path class="boca" d="M44 60q6 4 12 0"/>',
        triste: '<path class="traco" d="M31 45l12-6M69 45l-12-6"/>' + OLHO(38, 47, 9) + OLHO(62, 47, 9) +
            '<path class="boca" d="M43 64q7-6 14 0"/><path class="lagrima" d="M30 57q-3 5 0 7 3-2 0-7z"/>',
        x: '<path class="traco vermelho" d="M32 40l12 12M44 40 32 52M56 40l12 12M68 40 56 52"/><path class="boca" d="M42 62q2-3 4 0t4 0 4 0 4 0"/>',
        espanto: '<circle class="traco" cx="38" cy="45" r="6.5"/><circle class="traco" cx="62" cy="45" r="6.5"/>' +
            '<circle class="cheio" cx="38" cy="45" r="2.4"/><circle class="cheio" cx="62" cy="45" r="2.4"/><ellipse class="traco" cx="50" cy="62" rx="4" ry="4.5"/>',
    };
    const BYTE_SVG = '<svg viewBox="0 0 100 112" class="lc-byte-svg">' +
        '<line x1="50" y1="6" x2="50" y2="17" class="antena"/><circle cx="50" cy="6" r="5" class="luz"/>' +
        '<rect x="3" y="36" width="9" height="20" rx="4" class="orelha"/><rect x="88" y="36" width="9" height="20" rx="4" class="orelha"/>' +
        '<rect x="9" y="16" width="82" height="64" rx="18" class="cabeca"/>' +
        '<rect x="18" y="25" width="64" height="46" rx="12" class="tela"/>' +
        Object.entries(CARAS).map(([k, v]) => '<g class="cara cara-' + k + '">' + v + '</g>').join("") +
        '<rect x="28" y="84" width="44" height="24" rx="9" class="corpo"/><circle cx="50" cy="96" r="5" class="luz"/>' +
        '</svg>';
    document.querySelectorAll(".lc-byte").forEach((b) => { b.innerHTML = BYTE_SVG; b.dataset.cara = "normal"; });

    const ANIMS_BYTE = ["lc-pula", "lc-gira", "lc-danca", "lc-estica", "lc-nega", "lc-tonto", "lc-encolhe", "lc-murcha"];
    const REACOES = {
        ok: [["lc-pula", "feliz"], ["lc-gira", "estrela"], ["lc-danca", "coracao"], ["lc-estica", "feliz"], ["lc-pula", "estrela"], ["lc-danca", "feliz"]],
        erro: [["lc-nega", "triste"], ["lc-tonto", "x"], ["lc-encolhe", "espanto"], ["lc-murcha", "triste"], ["lc-nega", "espanto"]],
        combo: [["lc-gira", "estrela"], ["lc-danca", "coracao"], ["lc-estica", "estrela"]],
    };
    let ultimaReacao = null, voltaCara = 0;
    /** Reação sorteada (sem repetir a anterior): animação do corpo + expressão nos olhos. */
    function reagirByte(tipo, duracao = 1800) {
        const [anim, cara] = (ultimaReacao = sorte(REACOES[tipo].filter((r) => r !== ultimaReacao)));
        document.querySelectorAll(".lc-byte").forEach((b) => {
            b.dataset.cara = cara;
            ANIMS_BYTE.forEach((c) => b.classList.remove(c));
            animar(b, anim);
        });
        clearTimeout(voltaCara);
        voltaCara = setTimeout(() => document.querySelectorAll(".lc-byte").forEach((b) => { b.dataset.cara = "normal"; }), duracao);
    }
    setInterval(() => { // pisca de vez em quando
        document.querySelectorAll('.lc-byte[data-cara="normal"]').forEach((b) => {
            b.classList.add("pisca");
            setTimeout(() => b.classList.remove("pisca"), 160);
        });
    }, 3200);
    function confete(qtd) {
        if (reduzir) return;
        const cores = ["#00eaff", "#6a7dff", "#c77dff", "#ffdd55", "#b28cff"];
        for (let i = 0; i < qtd; i++) {
            const c = document.createElement("i");
            c.className = "lc-confete";
            c.style.left = 10 + Math.random() * 80 + "vw";
            c.style.background = cores[i % cores.length];
            c.style.setProperty("--dx", (Math.random() * 2 - 1) * 120 + "px");
            c.style.setProperty("--giro", Math.random() * 720 + "deg");
            c.style.animationDelay = Math.random() * 0.3 + "s";
            document.body.appendChild(c);
            setTimeout(() => c.remove(), 2400);
        }
    }
    const LUZES = {
        ok: ["#00eaff", "#6a7dff", "#9ff3ff", "#ffffff"],
        erro: ["#c77dff", "#7c3aed", "#e3c2ff"],
        combo: ["#00eaff", "#6a7dff", "#b28cff", "#c77dff", "#ffdd55", "#ffffff"],
    };
    /** Show de luzes: o painel brilha na cor da resposta e faíscas + onda saem do botão clicado. */
    function showDeLuzes(tipo, origem) {
        const painel = el.quiz.parentElement;
        ["lc-luz-ok", "lc-luz-erro", "lc-luz-combo"].forEach((c) => painel.classList.remove(c));
        animar(painel, "lc-luz-" + tipo);
        if (reduzir || !origem) return;
        const r = origem.getBoundingClientRect();
        const x = r.left + r.width / 2, y = r.top + r.height / 2;
        const cores = LUZES[tipo];
        const onda = document.createElement("i");
        onda.className = "lc-onda";
        onda.style.left = x + "px";
        onda.style.top = y + "px";
        onda.style.setProperty("--cor", cores[0]);
        onda.style.setProperty("--tam", tipo === "erro" ? 6 : 12);
        document.body.appendChild(onda);
        setTimeout(() => onda.remove(), 800);
        const qtd = tipo === "combo" ? 34 : tipo === "ok" ? 20 : 10;
        const alcance = tipo === "erro" ? 70 : 150;
        for (let i = 0; i < qtd; i++) {
            const f = document.createElement("i");
            const ang = (i / qtd) * Math.PI * 2 + Math.random() * 0.4;
            const dist = alcance * (0.45 + Math.random() * 0.75);
            f.className = "lc-faisca";
            f.style.left = x + "px";
            f.style.top = y + "px";
            f.style.setProperty("--cor", cores[i % cores.length]);
            f.style.setProperty("--dx", Math.cos(ang) * dist + "px");
            f.style.setProperty("--dy", Math.sin(ang) * dist - (tipo === "erro" ? 0 : 30) + "px");
            f.style.setProperty("--dur", 0.6 + Math.random() * 0.5 + "s");
            const s = 4 + Math.random() * 6;
            f.style.width = f.style.height = s + "px";
            document.body.appendChild(f);
            setTimeout(() => f.remove(), 1200);
        }
    }

    // ---------- Trilha e cartão do conceito ----------
    /** feitas = quantas fases aparecem como concluídas (padrão: as anteriores à atual). */
    const podeAbrir = (i) => jaConcluida || i <= faseMaxima;
    function renderTrilha(feitas = fase) {
        faseMaxima = Math.max(faseMaxima, Math.min(feitas, TOTAL_FASES - 1));
        el.trilha.innerHTML = "";
        el.trilha.classList.toggle("lc-trilha-livre", jaConcluida || faseMaxima > 0);
        for (let i = 0; i < TOTAL_FASES; i++) {
            const li = document.createElement("li");
            li.textContent = String(i + 1);
            if (i < feitas) li.className = "feita" + (i === feitas - 1 && feitas > fase ? " lc-nova" : "");
            else if (i === feitas) li.className = "atual";
            li.title = (fases[i] ? fases[i].titulo : "Fase " + (i + 1)) + (i < feitas ? " (concluída)" : "");
            if (podeAbrir(i) && i !== fase) {
                li.classList.add("lc-abrir");
                li.tabIndex = 0;
                li.setAttribute("role", "button");
                li.title += " · toque para jogar esta fase";
                const abrir = () => abrirFase(i);
                li.onclick = abrir;
                li.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrir(); } };
            }
            el.trilha.appendChild(li);
        }
        el.faseStat.textContent = Math.min(feitas + 1, TOTAL_FASES) + "/" + TOTAL_FASES;
    }

    /** Rejogar: abre o conceito da fase i (no meio de uma rodada, pergunta antes). */
    function abrirFase(i) {
        if (!fases[i] || !podeAbrir(i)) return;
        if (!el.quiz.hidden && respostas.length > 0 && !confirm("Sair desta rodada e ir para a fase " + (i + 1) + "?")) return;
        lembrarRodada(null);
        fase = i;
        mostrarCartao();
    }

    function mostrarCartao(revisaoNoQuiz) {
        const f = fases[fase];
        el.cartaoNum.textContent = "Fase " + (fase + 1) + " de " + TOTAL_FASES;
        el.cartaoTitulo.textContent = f.titulo;
        el.conceito.innerHTML = "";
        f.conceito.forEach((frase, i) => {
            const p = document.createElement("p");
            p.textContent = frase;
            p.className = "lc-cascata";
            p.style.animationDelay = 0.15 + i * 0.18 + "s";
            el.conceito.appendChild(p);
        });
        el.exemploQ.textContent = f.exemplo.afirmacao;
        el.exemploSelo.textContent = vfTexto(f.exemplo.resposta);
        el.exemploSelo.className = "lc-selo " + (f.exemplo.resposta ? "v" : "f");
        el.exemploPorque.textContent = f.exemplo.porque;
        const ex = el.exemploQ.parentElement;
        ex.style.animationDelay = 0.15 + f.conceito.length * 0.18 + "s";
        animar(ex, "lc-cascata");
        revendoNoQuiz = revisaoNoQuiz === "quiz";
        el.comecar.textContent = revendoNoQuiz ? "Voltar ao exercício" : "Começar!";
        renderTrilha();
        mostrar("cartao");
        el.comecar.focus();
    }

    // ---------- Rodada ----------
    const CHAVE_RODADA = "qc:licao2:rodada"; // fase cuja rodada ficou em andamento
    function lembrarRodada(v) {
        try { if (v == null) localStorage.removeItem(CHAVE_RODADA); else localStorage.setItem(CHAVE_RODADA, String(v)); } catch { /* ignora */ }
    }
    function comecarRodada() {
        lembrarRodada(fase);
        rodada = sortear(fase, PERGUNTAS_POR_FASE);
        respostas = [];
        revisao = [];
        emRevisao = false;
        combo = 0;
        maiorCombo = 0;
        inicioRodada = Date.now();
        el.combo.textContent = "";
        proximo();
    }

    function renderBarra() {
        const pct = emRevisao ? 100 : (respostas.length / rodada.length) * 100;
        el.barra.style.width = pct + "%";
        el.barra.parentElement.classList.toggle("revisao", emRevisao);
    }

    function botao(texto, valor, classe, tecla, icone) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "vf-btn " + classe;
        if (icone) b.replaceChildren(QCIcone.el(icone), " " + texto);
        else b.textContent = texto;
        b.dataset.valor = String(valor);
        if (tecla) b.dataset.tecla = tecla;
        b.onclick = () => responder(valor, b);
        el.opcoes.appendChild(b);
        return b;
    }

    function mostrarExercicio(x, kicker) {
        item = x;
        respondido = false;
        el.rever.disabled = false;
        el.kicker.textContent = kicker || KICKER[x.tipo];
        animar(el.kicker.parentElement, "lc-sobe");
        el.q.innerHTML = "";
        const t = document.createElement("span");
        t.textContent = x.q;
        el.q.appendChild(t);
        if (x.tipo === "byte") {
            const d = document.createElement("span");
            d.className = "lc-byte-disse " + (x.disse ? "v" : "f");
            d.replaceChildren(QCIcone.el("bot"), " Byte: " + vfTexto(x.disse));
            el.q.appendChild(d);
        }
        animar(el.q, "lc-pop");
        el.opcoes.innerHTML = "";
        el.opcoes.classList.toggle("lc-escolha", x.tipo === "escolha");
        if (x.tipo === "vf") {
            botao("Verdadeiro", true, "vf-true", "v");
            botao("Falso", false, "vf-false", "f");
        } else if (x.tipo === "byte") {
            botao("Acertou", true, "vf-true", "v", "thumbs-up");
            botao("Errou", false, "vf-false", "f", "thumbs-down");
        } else {
            embaralhar(x.opcoes).forEach((o, i) => botao(o, o, "lc-opcao", String(i + 1)));
        }
        [...el.opcoes.children].forEach((b, i) => {
            b.style.animationDelay = 0.08 + i * 0.07 + "s";
            animar(b, "lc-sobe");
        });
        renderBarra();
        mostrar("quiz");
    }

    function proximo() {
        if (!emRevisao) {
            const erros = respostas.filter((r) => !r).length;
            const reprovou = erros > rodada.length - ACERTOS_PARA_PASSAR;
            if (!reprovou && respostas.length < rodada.length) return mostrarExercicio(rodada[respostas.length]);
            emRevisao = true;
        }
        if (revisao.length) return mostrarExercicio(revisao.shift(), "Vamos tentar aquela de novo?");
        resultado();
    }

    function textoCerto(x) {
        if (x.tipo === "escolha") return "Resposta: " + x.a + ".";
        if (x.tipo === "byte") return "O Byte " + (x.a ? "acertou" : "errou") + ": é " + vfTexto(x.certa) + ".";
        return "A resposta certa é " + vfTexto(x.a) + ".";
    }

    function responder(valor, botaoClicado) {
        if (respondido || el.quiz.hidden) return;
        respondido = true;
        el.rever.disabled = true;
        const ok = valor === item.a;
        [...el.opcoes.children].forEach((b) => {
            b.disabled = true;
            if (b.dataset.valor === String(item.a)) b.classList.add("lc-certa");
        });
        if (!ok) botaoClicado.classList.add("lc-errada");

        if (!emRevisao) {
            respostas.push(ok);
            if (!ok) revisao.push(item);
        }
        if (ok) {
            combo++;
            maiorCombo = Math.max(maiorCombo, combo);
            animar(el.q, "lc-acerto");
            reagirByte(combo >= 3 ? "combo" : "ok");
            if (combo >= 2) {
                el.combo.replaceChildren(QCIcone.el("flame", null, true), " " + combo);
                animar(el.combo, "lc-pop");
            }
            (combo >= 3 ? SONS.combo : SONS.acerto)();
            showDeLuzes(combo >= 3 ? "combo" : "ok", botaoClicado);
            confete(combo >= 3 ? 18 : 6);
            abrirFolha(true, sorte(ELOGIOS) + (combo >= 3 ? " " + combo + " seguidas!" : ""), item.e);
        } else {
            combo = 0;
            el.combo.textContent = "";
            animar(el.q, "lc-treme");
            reagirByte("erro");
            showDeLuzes("erro", botaoClicado);
            SONS.erro();
            abrirFolha(false, sorte(CONSOLOS), textoCerto(item) + " " + item.e);
        }
        renderBarra();
    }

    function abrirFolha(ok, tituloTxt, texto) {
        el.folha.className = "lc-folha vf-licao-only " + (ok ? "ok" : "erro");
        el.folhaIcone.replaceChildren(QCIcone.el(ok ? "check" : "x"));
        el.folhaTitulo.textContent = tituloTxt;
        el.folhaTexto.textContent = texto;
        el.folha.hidden = false;
        animar(el.folha, "lc-folha-sobe");
        el.continuar.focus();
    }
    function fecharFolha() {
        el.folha.hidden = true;
    }

    // ---------- Resultado ----------
    function renderResumo(acertos, total) {
        const seg = Math.round((Date.now() - inicioRodada) / 1000);
        const stats = [
            ["Precisão", Math.round((acertos / total) * 100) + "%"],
            ["Maior sequência", String(maiorCombo)],
            ["Tempo", Math.floor(seg / 60) + ":" + String(seg % 60).padStart(2, "0")],
        ];
        el.stats.innerHTML = "";
        stats.forEach(([rotulo, valor], i) => {
            const d = document.createElement("div");
            d.className = "lc-stat lc-cascata";
            d.style.animationDelay = 0.3 + i * 0.12 + "s";
            d.innerHTML = "<strong></strong><span></span>";
            d.firstChild.textContent = valor;
            d.lastChild.textContent = rotulo;
            el.stats.appendChild(d);
        });
        // 3 estrelas = tudo certo; 2 = passou; 1 = tentou
        const n = acertos >= total && total === PERGUNTAS_POR_FASE ? 3 : acertos >= ACERTOS_PARA_PASSAR ? 2 : acertos > 0 ? 1 : 0;
        el.estrelas.innerHTML = "";
        for (let i = 0; i < 3; i++) {
            const s = document.createElement("span");
            s.appendChild(QCIcone.el("star", null, true));
            if (i < n) {
                s.className = "acesa";
                s.style.animationDelay = 0.35 + i * 0.2 + "s";
            }
            el.estrelas.appendChild(s);
        }
    }

    function resultado() {
        const acertos = respostas.filter(Boolean).length;
        renderResumo(acertos, respostas.length);
        if (acertos >= ACERTOS_PARA_PASSAR) return faseConcluida(acertos);
        SONS.reprovou();
        el.fimTitulo.textContent = "Quase lá!";
        el.fimTexto.textContent = "Você acertou " + acertos + " de " + respostas.length +
            ". Para passar da fase " + (fase + 1) + " é preciso acertar " + ACERTOS_PARA_PASSAR + " de " + PERGUNTAS_POR_FASE +
            ". Dê uma olhada no conceito e tente de novo com outros exercícios.";
        el.fimRever.hidden = false;
        el.fimAcao.textContent = "Tentar de novo";
        el.fimAcao.onclick = comecarRodada;
        mostrar("fim");
        setTimeout(() => reagirByte("erro", 4000), 260);
        el.fimAcao.focus();
    }

    function faseConcluida(acertos) {
        const concluida = fase + 1;
        if (concluida >= TOTAL_FASES) return concluirLicao(acertos);
        const proximoTxt = "Próximo assunto: " + fases[concluida].titulo + ".";
        // O servidor credita os pontos da fase só na primeira vez (refazer não dá de novo)
        missao.progresso(pctDaFase(concluida)).then((r) => {
            const pts = r && r.ok && r.data ? r.data.pontosConcedidos || 0 : 0;
            if (pts > 0 && !el.fim.hidden) {
                el.fimTexto.textContent = "+" + pts + " pts no seu perfil! " + proximoTxt;
                animar(el.fimTexto, "lc-pop");
            }
        });
        lembrarRodada(null);
        SONS.fase();
        confete(40);
        setTimeout(() => showDeLuzes("combo", el.estrelas), 450);
        el.fimTitulo.textContent = "Fase " + concluida + " concluída!";
        el.fimTexto.textContent = proximoTxt;
        el.fimRever.hidden = true;
        el.fimAcao.textContent = "Ir para a fase " + (concluida + 1);
        el.fimAcao.onclick = () => {
            fase = concluida;
            mostrarCartao();
        };
        renderTrilha(concluida);
        mostrar("fim");
        el.fimAcao.focus();
    }

    async function concluirLicao(acertos) {
        fase = TOTAL_FASES;
        lembrarRodada(null);
        renderTrilha();
        SONS.fase();
        confete(90);
        el.fimTitulo.textContent = "Lição concluída!";
        el.fimTexto.textContent = "Você passou pelas " + TOTAL_FASES + " fases. Registrando…";
        el.fimRever.hidden = true;
        el.fimAcao.textContent = "Voltar para a home";
        el.fimAcao.onclick = () => { location.href = "../../index.html"; };
        jaConcluida = true; // a partir de agora, qualquer fase pode ser rejogada pela trilha
        renderTrilha();
        mostrar("fim");
        const r = await missao.concluir();
        let msg = "Agora você sabe usar NÃO, E, OU e SE...ENTÃO, a base de todo \"if\".";
        if (!r.ok) msg += " " + Achievements.rejectionMessage(r);
        else if (r.pontos > 0) msg += " +" + r.pontos + " pts no seu perfil.";
        else msg += " (Lição refeita: os pontos já tinham sido ganhos.)";
        el.fimTexto.textContent = msg;
        el.fimAcao.focus();
    }

    // ---------- Carregamento ----------
    /** Fase de onde continuar, a partir do percentual salvo da missão 2 (sem sessão/offline: fase 1). */
    async function carregarCheckpoint() {
        try {
            const r = await fetch("/api/missoes", { credentials: "same-origin" });
            if (!r.ok) return 0;
            const dados = await r.json();
            const m = (dados.missoes || []).find((x) => x.numero === 2);
            jaConcluida = !!m && (m.status === "COMPLETED" || (m.conclusoes || 0) > 0);
            if (!m || m.status === "COMPLETED") return 0;
            return faseDoPct(m.percentual || 0);
        } catch {
            return 0;
        }
    }

    async function carregarFases() {
        const lista = await Promise.all(
            Array.from({ length: TOTAL_FASES }, (_, i) =>
                fetch("licao/fase-" + (i + 1) + ".json", { credentials: "same-origin" }).then((r) => {
                    if (!r.ok) throw new Error("fase " + (i + 1) + ": HTTP " + r.status);
                    return r.json();
                })
            )
        );
        fases.push(...lista);
    }

    el.continuar.onclick = () => {
        if (!respondido) return;
        fecharFolha();
        proximo();
    };
    el.rever.onclick = () => { if (!respondido) mostrarCartao("quiz"); };
    el.fimRever.onclick = () => mostrarCartao();
    el.comecar.onclick = () => {
        if (revendoNoQuiz) {
            revendoNoQuiz = false;
            mostrar("quiz");
        } else {
            comecarRodada();
        }
    };
    const IR_MENU = "../../index.html";
    el.menu.onclick = () => {
        const noMeio = !el.quiz.hidden && fase < TOTAL_FASES;
        if (!noMeio || typeof el.sair.showModal !== "function") { location.href = IR_MENU; return; }
        el.sairTexto.textContent = "Seu progresso fica salvo. Quando voltar, você recomeça a fase " + (fase + 1) +
            " (" + fases[fase].titulo + ") a partir da 1ª pergunta.";
        el.sair.showModal();
        el.sairFica.focus();
    };
    el.sairFica.onclick = () => el.sair.close();
    el.sairVai.onclick = () => { location.href = IR_MENU; };
    document.addEventListener("keydown", (e) => {
        if (el.sair.open) return;
        if (e.key.toLowerCase() === "c" && !el.quiz.hidden && !respondido) { el.rever.click(); return; }
        if (el.quiz.hidden || e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
        if (e.key === "Enter" && respondido && !el.folha.hidden) {
            e.preventDefault();
            el.continuar.click();
            return;
        }
        const b = el.opcoes.querySelector('[data-tecla="' + e.key.toLowerCase() + '"]');
        if (b && !respondido) b.click();
    });

    // Na 5173 (Vite) o script pode rodar depois do DOMContentLoaded: inicia já se o DOM estiver pronto.
    const iniciar = async () => {
        renderTrilha();
        try {
            const [, inicio] = await Promise.all([carregarFases(), carregarCheckpoint()]);
            fase = inicio;
            let emAndamento = null;
            try { emAndamento = localStorage.getItem(CHAVE_RODADA); } catch { /* ignora */ }
            if (emAndamento === String(fase)) {
                renderTrilha();
                comecarRodada(); // saiu no meio da fase: volta para a 1ª pergunta dela
            } else {
                mostrarCartao();
            }
            window.LicaoCarregando && LicaoCarregando.pronto();
        } catch (e) {
            console.error("[Lição 2]", e);
            el.fimTitulo.textContent = "Não foi possível carregar a lição";
            el.fimTexto.textContent = "Verifique sua conexão e recarregue a página.";
            el.fimRever.hidden = true;
            el.fimAcao.textContent = "Recarregar";
            el.fimAcao.onclick = () => location.reload();
            mostrar("fim");
            window.LicaoCarregando && LicaoCarregando.pronto();
        }
    };
    if (document.readyState === "loading") window.addEventListener("DOMContentLoaded", iniciar);
    else iniciar();
})();
