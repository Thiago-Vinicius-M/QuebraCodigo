// Tela de carregamento das lições da trilha (mesmo visual da lição 1, em /motor/).
// Uso em qualquer lição nova: coloque <script src=".../games/js/licao-carregando.js"></script> logo no
// início do <body> (sem defer, para cobrir a página desde o primeiro quadro) e chame
// LicaoCarregando.pronto() quando o conteúdo estiver na tela. Só aparece com ?missao=N na URL, então
// a mesma página aberta como jogo livre não é afetada. Se pronto() nunca for chamado, some sozinha.
(function () {
    const MINIMO_MS = 600;   // evita um "pisca" quando carrega rápido
    const LIMITE_MS = 12000; // segurança: nunca prende o aluno na tela de carregamento
    const ativa = /[?&]missao=\d/.test(location.search);
    let tela = null, saiu = false;
    const inicio = performance.now();

    function pronto() {
        if (!tela || saiu) return;
        saiu = true;
        const espera = Math.max(0, MINIMO_MS - (performance.now() - inicio));
        setTimeout(() => {
            tela.classList.add("saindo");
            setTimeout(() => tela.remove(), 600);
        }, espera);
    }
    window.LicaoCarregando = { pronto };
    if (!ativa) return;

    const css = document.createElement("style");
    css.textContent =
        "#licaoCarregando{position:fixed;inset:0;z-index:100000;display:flex;flex-direction:column;align-items:center;" +
        "justify-content:center;gap:28px;font-family:'Segoe UI',Arial,sans-serif;color:#cfe6f2;transition:opacity .6s ease;" +
        "background:radial-gradient(ellipse at center,rgba(48,248,248,.10),transparent 60%),linear-gradient(180deg,#071422 0%,#030509 100%)}" +
        "#licaoCarregando.saindo{opacity:0;pointer-events:none}" +
        "#licaoCarregando img{width:min(220px,45vw);filter:drop-shadow(0 0 18px rgba(48,248,248,.45));animation:lcgFlutua 2.4s ease-in-out infinite}" +
        "#licaoCarregando .barra{width:min(260px,60vw);height:6px;border-radius:3px;background:rgba(255,255,255,.10);overflow:hidden}" +
        "#licaoCarregando .barra i{display:block;width:40%;height:100%;border-radius:3px;background:linear-gradient(90deg,#30f8f8,#b28cff);" +
        "box-shadow:0 0 10px #30f8f8;animation:lcgBarra 1.2s ease-in-out infinite}" +
        "#licaoCarregando p{margin:0;font-size:14px;letter-spacing:.08em;opacity:.8}" +
        "@keyframes lcgFlutua{50%{transform:translateY(-8px)}}" +
        "@keyframes lcgBarra{from{transform:translateX(-100%)}to{transform:translateX(260%)}}" +
        "@media (prefers-reduced-motion:reduce){#licaoCarregando *{animation:none!important}}";
    document.head.appendChild(css);

    tela = document.createElement("div");
    tela.id = "licaoCarregando";
    tela.setAttribute("role", "status");
    tela.setAttribute("aria-live", "polite");
    tela.innerHTML = '<img src="/img/login/LogoQuebraCodigo.png" alt="Quebra Código"><div class="barra"><i></i></div><p>Carregando lição...</p>';
    (document.body || document.documentElement).appendChild(tela);
    setTimeout(pronto, LIMITE_MS);
})();
