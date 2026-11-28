// Gera os objetos pequenos da história (props): as chaves do ato 3, a alavanca da chave geral, os conectores e a
// peça queimada do Byte. Pixel art desenhada como texto, com o contorno e a paleta da oficina.
// Rodar: node app/frontend/src/motor/assets/props/fonte/gerar-props.mjs (escreve só em assets/props/png/).
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { COR, Tela } from "../../oficina/fonte/desenho.mjs";

const SAIDA = join(dirname(fileURLToPath(import.meta.url)), "..", "png");

const CORES = {
  k: COR.contorno,
  o: "#e8b040", O: "#ffe07a", d: "#966418",
  g: "#6e88aa", G: "#bed0e6",
  r: "#d23c46", R: "#ff7878",
  y: COR.perigo, Y: "#ffe27a",
  b: "#1a64c8", B: "#5aa0ff",
  v: "#d23c46", V: "#ff8a8a",
  a: "#e8a020", A: "#ffe070",
  c: COR.ciano, C: COR.cianoBrilho,
  p: "#20242e", P: "#3a3e48", s: "#58504a",
  w: "#f0f8ff",
};

function desenhar(linhas) {
  const t = new Tela(linhas[0].length, linhas.length);
  linhas.forEach((linha, y) => [...linha].forEach((ch, x) => CORES[ch] && t.px(x, y, CORES[ch])));
  return t;
}

const PROPS = {
  chaveDaPorta: [
    ".kkk.......",
    "kOook......",
    "ko.okkkkkkk",
    "kOooooooooo",
    "kkkk.kdk.dk",
    "....k.k..k.",
  ],
  chaveDeFenda: [
    "kkkk.......",
    "krrrkkkkkk.",
    "kRrrkGGGGGGk",
    "krrrkggggk.",
    "kkkk.kkkk..",
  ].map((l) => l.padEnd(12, ".")),
  chaveInglesa: [
    "kk........kk",
    "kgk......kGk",
    "kGgkkkkkkgGk",
    ".kGGGGGGGGk.",
    "..kkkkkkkk..",
  ],
  // Alavanca da chave geral presa na parede: ligada (para cima, LED verde) e desligada (para baixo, LED vermelho).
  chaveGeral_ligada: [
    "kkkkkkkkkkkk",
    "kyykyykyykyk",
    "kggggggggggk",
    "kgkkkkkGkkgk",
    "kgkcckkGkkgk",
    "kgkcCkkGkkgk",
    "kgkkkkkkkkgk",
    "kgkkkkkwwkgk",
    "kggggggggggk",
    "kkkkkkkkkkkk",
  ],
  chaveGeral_desligada: [
    "kkkkkkkkkkkk",
    "kyykyykyykyk",
    "kggggggggggk",
    "kgkkkkkkkkgk",
    "kgkrrkkwwkgk",
    "kgkRrkkGkkgk",
    "kgkkkkkGkkgk",
    "kgkkkkkGkkgk",
    "kggggggggggk",
    "kkkkkkkkkkkk",
  ],
  conectorAzul: [".kkk.", "kbBbk", "kbCbk", "kgggk", ".kgk."],
  conectorVermelho: [".kkk.", "kvVvk", "kvRvk", "kgggk", ".kgk."],
  conectorAmarelo: [".kkk.", "kaAak", "kaYak", "kgggk", ".kgk."],
  pecaQueimada: [".kkk.", "kpPsk", "kPpPk", "ksgpk", ".kgk."],
};

mkdirSync(SAIDA, { recursive: true });
for (const [nome, linhas] of Object.entries(PROPS)) {
  const t = desenhar(linhas);
  writeFileSync(join(SAIDA, `${nome}.png`), t.png());
  console.log(`${nome}.png ${t.largura}x${t.altura}`);
}
