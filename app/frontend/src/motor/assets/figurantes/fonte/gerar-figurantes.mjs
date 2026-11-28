// Figurantes do ato 2 por troca de paleta: cientistas (folha do Lito com jaleco, cabelo e pele variados) e robôs
// de serviço (folha do Byte em laranja e verde). Mesmo layout de quadros das folhas de origem.
// Rodar: node app/frontend/src/motor/assets/figurantes/fonte/gerar-figurantes.mjs (escreve em assets/figurantes/png/).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { codificarPng, decodificarPng } from "../../oficina/fonte/png.mjs";

const ASSETS = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const SAIDA = join(ASSETS, "figurantes", "png");

const JALECO = { "#a27cf4": "#ffffff", "#8256e4": "#eef3fa", "#6038c4": "#d4deec", "#40228c": "#9aa8c0" };
const CABELOS = {
  loiro: { "#6a4470": "#f0cc78", "#3c2446": "#c89a48", "#22122a": "#8a6428" },
  grisalho: { "#6a4470": "#d8dce6", "#3c2446": "#a0a6b4", "#22122a": "#6a7080" },
  preto: { "#6a4470": "#3a3440", "#3c2446": "#1c1820", "#22122a": "#0c0a10" },
  ruivo: { "#6a4470": "#f08a50", "#3c2446": "#c05828", "#22122a": "#7a3418" },
};
const PELES = {
  clara: { "#d4925f": "#f4cca8", "#b47048": "#e0a882", "#864c2e": "#b47a58" },
  media: {},
  escura: { "#d4925f": "#8a5434", "#b47048": "#6a3c24", "#864c2e": "#4a2814" },
};
const ROBOS = {
  laranja: { "#eaf4ff": "#ffd79a", "#bcd0e6": "#f0a040", "#8ea8c6": "#c47422", "#5e7898": "#844a14", "#1a64c8": "#3a3a48", "#3a8ae8": "#5a5a6a" },
  verde: { "#eaf4ff": "#c8f4cc", "#bcd0e6": "#6cc878", "#8ea8c6": "#3a9450", "#5e7898": "#22603a", "#1a64c8": "#145028", "#3a8ae8": "#2a7a40" },
};

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

function recolorir(img, ...mapas) {
  const rgba = Buffer.from(img.rgba);
  const trocas = mapas.flatMap((m) => Object.entries(m).map(([de, para]) => [rgb(de), rgb(para)]));
  for (let o = 0; o < rgba.length; o += 4) {
    if (!rgba[o + 3]) continue;
    for (const [de, para] of trocas) {
      if (rgba[o] === de[0] && rgba[o + 1] === de[1] && rgba[o + 2] === de[2]) {
        [rgba[o], rgba[o + 1], rgba[o + 2]] = para;
        break;
      }
    }
  }
  return codificarPng(img.largura, img.altura, rgba);
}

const lito = decodificarPng(readFileSync(join(ASSETS, "protagonista/spritesheet/protagonista_spritesheet.png")));
const byte = decodificarPng(readFileSync(join(ASSETS, "byte/spritesheet/byte_spritesheet.png")));
mkdirSync(SAIDA, { recursive: true });

const cientistas = [["loiro", "media"], ["grisalho", "clara"], ["preto", "escura"], ["ruivo", "clara"]];
for (const [cabelo, pele] of cientistas) {
  writeFileSync(join(SAIDA, `cientista_${cabelo}.png`), recolorir(lito, JALECO, CABELOS[cabelo], PELES[pele]));
}
for (const cor of Object.keys(ROBOS)) writeFileSync(join(SAIDA, `robo_${cor}.png`), recolorir(byte, ROBOS[cor]));
console.log("figurantes gerados em", SAIDA);
