// Gera src/main/resources/static/js/icones.js com os ícones Lucide usados nas páginas estáticas (jogos, Lição 2, cursos).
// Só os ícones da lista entram, para o arquivo ficar pequeno. Rodar em frontend/: node scripts/gerar-icones.mjs
import { writeFileSync, readFileSync } from "node:fs";
import { icons } from "lucide";

const USADOS = [
  "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "ChevronLeft", "ChevronRight", "Undo2",
  "Volume2", "VolumeX", "Bot", "ThumbsUp", "ThumbsDown", "Flame", "Check", "X", "Star",
  "PartyPopper", "Trophy", "Flag", "Bomb", "Timer", "CircleCheck", "Lightbulb", "RotateCw", "Play",
];
const versao = JSON.parse(readFileSync(new URL("../node_modules/lucide/package.json", import.meta.url))).version;
const kebab = (n) => n.replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/([a-zA-Z])(\d)/g, "$1-$2").toLowerCase();
const dados = {};
for (const nome of USADOS) {
  if (!icons[nome]) throw new Error("Ícone inexistente no Lucide: " + nome);
  dados[kebab(nome)] = icons[nome];
}
const js = `// GERADO por frontend/scripts/gerar-icones.mjs a partir do Lucide ${versao} (licença ISC, https://lucide.dev). Não editar à mão.
// Uso: QCIcone.svg("check")  -> texto <svg>  |  QCIcone.el("check") -> elemento  |  <i data-icone="check"></i> + QCIcone.trocar()
(function () {
  var ICONES = ${JSON.stringify(dados)};
  function attrs(o) { var s = ""; for (var k in o) s += " " + k + '="' + String(o[k]).replace(/"/g, "&quot;") + '"'; return s; }
  // cheio = true pinta o miolo (estrela acesa, play).
  function svg(nome, classe, cheio) {
    var no = ICONES[nome];
    if (!no) return "";
    var filhos = no.map(function (f) { return "<" + f[0] + attrs(f[1]) + "/>"; }).join("");
    return '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" fill="' + (cheio ? "currentColor" : "none") + '" stroke="currentColor"' +
      ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="vertical-align:-0.125em;flex-shrink:0" class="icone icone-' + nome +
      (classe ? " " + classe : "") + '">' + filhos + "</svg>";
  }
  function el(nome, classe, cheio) {
    var t = document.createElement("template");
    t.innerHTML = svg(nome, classe, cheio);
    return t.content.firstChild;
  }
  function trocar(raiz) {
    (raiz || document).querySelectorAll("i[data-icone]").forEach(function (i) {
      var novo = el(i.getAttribute("data-icone"), i.className, i.hasAttribute("data-cheio"));
      if (novo) i.replaceWith(novo);
    });
  }
  // Para as páginas com React via <script>: <QCIcone.Icone nome="check" cheio />
  function Icone(p) {
    return window.React.createElement("span", {
      className: "icone-caixa" + (p.className ? " " + p.className : ""), "aria-hidden": "true",
      style: { display: "inline-flex", lineHeight: 0 }, dangerouslySetInnerHTML: { __html: svg(p.nome, null, p.cheio) },
    });
  }
  var api = { svg: svg, el: el, trocar: trocar, Icone: Icone, nomes: Object.keys(ICONES) };
  if (typeof window !== "undefined") window.QCIcone = api;
  if (typeof document !== "undefined" && document.readyState !== "loading") trocar();
  else if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", function () { trocar(); });
})();
`;
writeFileSync(new URL("../../src/main/resources/static/js/icones.js", import.meta.url), js);
console.log("icones.js:", Object.keys(dados).join(", "));
