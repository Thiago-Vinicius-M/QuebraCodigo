// Primitivas de pixel art usadas por gerar-oficina.mjs. Cores em "#rrggbb"; toda escrita faz mistura alfa.
import { codificarPng } from "./png.mjs";

// Paleta extraída da referência principal (ref/d37ac691-...png), amostrando piso, paredes, luzes e objetos.
export const COR = {
  contorno: "#081028",
  vazio: "#040a18",
  sombra: "#000614",

  piso: "#204068",
  pisoClaro: "#244a72",
  pisoEscuro: "#1c3a60",
  junta: "#132a4a",
  juntaBrilho: "#2c5682",
  rebite: "#3a6490",
  rebiteSombra: "#12284a",

  paredeTopo: "#184068",
  paredeTopoClaro: "#28568a",
  paredeTopoBrilho: "#3c6e9e",
  paredeTopoEscuro: "#123058",
  paredeFace: "#10284a",
  paredeFaceClara: "#183a62",
  paredeFaceEscura: "#0a1a36",
  recesso: "#061024",

  tampo: "#346494",
  tampoClaro: "#4e80b2",
  tampoBrilho: "#6c9ccc",
  lateral: "#22466e",
  frente: "#1a3a60",
  frenteEscura: "#11284a",

  cianoBrilho: "#d0ffff",
  ciano: "#30f8f8",
  cianoMedio: "#10b0e8",
  cianoEscuro: "#105888",
  telaFundo: "#0a4a7a",

  laranjaClaro: "#e8a048",
  laranja: "#c87828",
  laranjaEscuro: "#8a4c18",

  vermelhoClaro: "#d04a34",
  vermelho: "#a83018",
  vermelhoEscuro: "#641a14",

  perigo: "#d8a028",
  perigoEscuro: "#8a6418",

  azulVivo: "#1a64c8",
  azulVivoClaro: "#3a8ae8",
  azulVivoEscuro: "#0c3a80",

  verdeClaro: "#4aa85a",
  verde: "#2a7a40",
  verdeEscuro: "#145028",

  bordo: "#7a2040",
  bordoClaro: "#9a3458",
  bordoEscuro: "#401028",

  papel: "#c8b894",
  papelEscuro: "#9a8a6a",
  cinzaClaro: "#a8c0d8",
  cinza: "#6a88aa",
  cinzaEscuro: "#3a5070",
};

function rgb(hex) {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

export class Tela {
  constructor(largura, altura) {
    this.largura = largura;
    this.altura = altura;
    this.rgba = Buffer.alloc(largura * altura * 4);
  }

  px(x, y, cor, alfa = 1) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.largura || y >= this.altura || alfa <= 0) return;
    const o = (y * this.largura + x) * 4;
    const [r, g, b] = rgb(cor);
    const aFundo = this.rgba[o + 3] / 255;
    const aFinal = alfa + aFundo * (1 - alfa);
    const mistura = (novo, velho) => Math.round((novo * alfa + velho * aFundo * (1 - alfa)) / aFinal);
    this.rgba[o] = mistura(r, this.rgba[o]);
    this.rgba[o + 1] = mistura(g, this.rgba[o + 1]);
    this.rgba[o + 2] = mistura(b, this.rgba[o + 2]);
    this.rgba[o + 3] = Math.round(aFinal * 255);
  }

  ret(x, y, l, a, cor, alfa = 1) {
    for (let j = 0; j < a; j++) for (let i = 0; i < l; i++) this.px(x + i, y + j, cor, alfa);
  }

  linhaH(x, y, l, cor, alfa = 1) {
    this.ret(x, y, l, 1, cor, alfa);
  }

  linhaV(x, y, a, cor, alfa = 1) {
    this.ret(x, y, 1, a, cor, alfa);
  }

  borda(x, y, l, a, cor, alfa = 1) {
    this.linhaH(x, y, l, cor, alfa);
    this.linhaH(x, y + a - 1, l, cor, alfa);
    this.linhaV(x, y + 1, a - 2, cor, alfa);
    this.linhaV(x + l - 1, y + 1, a - 2, cor, alfa);
  }

  // Retângulo com os quatro cantos cortados em 1 px (silhueta arredondada da referência).
  retArredondado(x, y, l, a, cor, alfa = 1) {
    this.ret(x + 1, y, l - 2, a, cor, alfa);
    this.linhaV(x, y + 1, a - 2, cor, alfa);
    this.linhaV(x + l - 1, y + 1, a - 2, cor, alfa);
  }

  disco(cx, cy, r, cor, alfa = 1) {
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) this.px(cx + x, cy + y, cor, alfa);
    }
  }

  anel(cx, cy, r, cor, alfa = 1) {
    for (let y = -r - 1; y <= r + 1; y++) {
      for (let x = -r - 1; x <= r + 1; x++) {
        const d = Math.sqrt(x * x + y * y);
        if (Math.abs(d - r) < 0.6) this.px(cx + x, cy + y, cor, alfa);
      }
    }
  }

  linha(x0, y0, x1, y1, cor, alfa = 1) {
    const passos = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= passos; i++) this.px(x0 + ((x1 - x0) * i) / passos, y0 + ((y1 - y0) * i) / passos, cor, alfa);
  }

  // Traço espesso de raio r (igual em qualquer inclinação).
  traco(x0, y0, x1, y1, r, cor, alfa = 1) {
    const passos = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= passos; i++) this.disco(Math.round(x0 + ((x1 - x0) * i) / passos), Math.round(y0 + ((y1 - y0) * i) / passos), r, cor, alfa);
  }

  // Brilho suave em volta de uma fonte de luz: alfa cai linearmente até o raio.
  halo(cx, cy, raio, cor, alfaMax = 0.35) {
    for (let y = -raio; y <= raio; y++) {
      for (let x = -raio; x <= raio; x++) {
        const d = Math.sqrt(x * x + y * y);
        if (d <= raio) this.px(cx + x, cy + y, cor, alfaMax * (1 - d / raio));
      }
    }
  }

  haloRet(x, y, l, a, raio, cor, alfaMax = 0.3) {
    for (let j = -raio; j < a + raio; j++) {
      for (let i = -raio; i < l + raio; i++) {
        const dx = i < 0 ? -i : i >= l ? i - l + 1 : 0;
        const dy = j < 0 ? -j : j >= a ? j - a + 1 : 0;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > 0 && d <= raio) this.px(x + i, y + j, cor, alfaMax * (1 - d / raio));
      }
    }
  }

  rebite(x, y) {
    this.px(x, y, COR.rebite);
    this.px(x + 1, y + 1, COR.rebiteSombra);
  }

  // Sombra projetada para baixo e para a direita (luz vinda de cima), igual em todos os objetos.
  sombra(x, y, l, a) {
    this.retArredondado(x + 2, y + 3, l, a, COR.sombra, 0.45);
    this.retArredondado(x + 3, y + 4, l, a, COR.sombra, 0.15);
  }

  // Volume visto de cima em 3/4: tampo (com brilho na borda superior) e face frontal mais escura abaixo dele.
  // Toda a altura do volume é contornada em escuro, como na referência.
  bloco(x, y, l, alturaTampo, alturaFrente, cores = {}) {
    const c = {
      tampo: COR.tampo,
      tampoClaro: COR.tampoClaro,
      tampoBrilho: COR.tampoBrilho,
      frente: COR.frente,
      frenteEscura: COR.frenteEscura,
      ...cores,
    };
    const a = alturaTampo + alturaFrente;
    this.sombra(x, y, l, a);
    this.retArredondado(x, y, l, a, COR.contorno);
    this.ret(x + 1, y + 1, l - 2, alturaTampo - 1, c.tampo);
    this.linhaH(x + 2, y + 1, l - 4, c.tampoBrilho);
    this.linhaV(x + 1, y + 2, alturaTampo - 3, c.tampoClaro);
    this.linhaH(x + 1, y + alturaTampo - 1, l - 2, c.frenteEscura);
    if (alturaFrente > 1) {
      this.ret(x + 1, y + alturaTampo, l - 2, alturaFrente - 1, c.frente);
      this.linhaH(x + 1, y + a - 2, l - 2, c.frenteEscura);
    }
  }

  // Tela luminosa (monitor, painel): fundo, linhas de interface abstratas e halo. Sem texto.
  tela(x, y, l, a, ligada = true) {
    this.ret(x, y, l, a, COR.contorno);
    if (!ligada) {
      this.ret(x + 1, y + 1, l - 2, a - 2, "#0c1a2e");
      this.linha(x + 2, y + a - 3, x + l - 3, y + 2, "#1a2c44");
      return;
    }
    this.ret(x + 1, y + 1, l - 2, a - 2, COR.cianoMedio);
    this.ret(x + 2, y + 2, l - 4, a - 4, COR.telaFundo, 0.35);
    for (let j = y + 3; j < y + a - 2; j += 3) this.linhaH(x + 3, j, Math.max(1, ((j * 7) % (l - 5)) + 1), COR.ciano);
    this.linhaH(x + 1, y + 1, l - 2, COR.cianoBrilho, 0.6);
    this.haloRet(x, y, l, a, 4, COR.ciano, 0.22);
  }

  // Faixa diagonal amarela e escura de sinalização de perigo, recortada no retângulo dado.
  listrasPerigo(x, y, l, a, largura = 4) {
    for (let j = 0; j < a; j++) {
      for (let i = 0; i < l; i++) {
        const faixa = Math.floor((i + j) / largura) % 2 === 0;
        this.px(x + i, y + j, faixa ? COR.perigo : COR.frenteEscura);
      }
    }
  }

  // Cópia espelhada horizontalmente (variante esquerda/direita sem redesenhar).
  espelhada() {
    const nova = new Tela(this.largura, this.altura);
    for (let y = 0; y < this.altura; y++) {
      for (let x = 0; x < this.largura; x++) {
        this.rgba.copy(nova.rgba, (y * this.largura + (this.largura - 1 - x)) * 4, (y * this.largura + x) * 4, (y * this.largura + x) * 4 + 4);
      }
    }
    return nova;
  }

  colar(outra, dx, dy) {
    for (let y = 0; y < outra.altura; y++) {
      for (let x = 0; x < outra.largura; x++) {
        const o = (y * outra.largura + x) * 4;
        const a = outra.rgba[o + 3] / 255;
        if (a === 0) continue;
        const hex = "#" + [0, 1, 2].map((k) => outra.rgba[o + k].toString(16).padStart(2, "0")).join("");
        this.px(dx + x, dy + y, hex, a);
      }
    }
  }

  png() {
    return codificarPng(this.largura, this.altura, this.rgba);
  }
}
