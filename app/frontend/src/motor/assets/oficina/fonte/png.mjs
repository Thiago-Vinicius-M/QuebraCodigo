// Codificador e decodificador PNG mínimos (RGBA/RGB 8 bits, sem entrelaçamento), só com zlib do Node.
// Evita instalar dependências de imagem para produzir os assets da oficina.
import { deflateSync, inflateSync } from "node:zlib";

const TABELA_CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) c = TABELA_CRC[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function bloco(tipo, dados) {
  const tamanho = Buffer.alloc(4);
  tamanho.writeUInt32BE(dados.length);
  const corpo = Buffer.concat([Buffer.from(tipo, "ascii"), dados]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(corpo));
  return Buffer.concat([tamanho, corpo, crc]);
}

const ASSINATURA = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export function codificarPng(largura, altura, rgba) {
  const cabecalho = Buffer.alloc(13);
  cabecalho.writeUInt32BE(largura, 0);
  cabecalho.writeUInt32BE(altura, 4);
  cabecalho[8] = 8; // bits por canal
  cabecalho[9] = 6; // RGBA
  const linhas = Buffer.alloc((largura * 4 + 1) * altura);
  for (let y = 0; y < altura; y++) {
    linhas[y * (largura * 4 + 1)] = 0; // filtro "None"
    rgba.copy(linhas, y * (largura * 4 + 1) + 1, y * largura * 4, (y + 1) * largura * 4);
  }
  return Buffer.concat([
    ASSINATURA,
    bloco("IHDR", cabecalho),
    bloco("IDAT", deflateSync(linhas, { level: 9 })),
    bloco("IEND", Buffer.alloc(0)),
  ]);
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

// Devolve { largura, altura, rgba } sempre em RGBA.
export function decodificarPng(arquivo) {
  if (!arquivo.subarray(0, 8).equals(ASSINATURA)) throw new Error("não é PNG");
  let pos = 8, largura, altura, tipoCor, profundidade, entrelacado;
  const idat = [];
  while (pos < arquivo.length) {
    const tamanho = arquivo.readUInt32BE(pos);
    const tipo = arquivo.toString("ascii", pos + 4, pos + 8);
    const dados = arquivo.subarray(pos + 8, pos + 8 + tamanho);
    if (tipo === "IHDR") {
      largura = dados.readUInt32BE(0);
      altura = dados.readUInt32BE(4);
      profundidade = dados[8];
      tipoCor = dados[9];
      entrelacado = dados[12];
    } else if (tipo === "IDAT") idat.push(dados);
    else if (tipo === "IEND") break;
    pos += 12 + tamanho;
  }
  const canais = { 2: 3, 6: 4 }[tipoCor];
  if (profundidade !== 8 || !canais || entrelacado) {
    throw new Error(`formato não suportado: cor ${tipoCor}, ${profundidade} bits, entrelaçado ${entrelacado}`);
  }
  const bruto = inflateSync(Buffer.concat(idat));
  const passo = largura * canais;
  const atual = Buffer.alloc(passo), anterior = Buffer.alloc(passo);
  const rgba = Buffer.alloc(largura * altura * 4);
  for (let y = 0; y < altura; y++) {
    const filtro = bruto[y * (passo + 1)];
    const linha = bruto.subarray(y * (passo + 1) + 1, (y + 1) * (passo + 1));
    for (let i = 0; i < passo; i++) {
      const a = i >= canais ? atual[i - canais] : 0, b = anterior[i], c = i >= canais ? anterior[i - canais] : 0;
      const preditor = [0, a, b, (a + b) >> 1, paeth(a, b, c)][filtro];
      atual[i] = (linha[i] + preditor) & 0xff;
    }
    for (let x = 0; x < largura; x++) {
      const o = (y * largura + x) * 4;
      rgba[o] = atual[x * canais];
      rgba[o + 1] = atual[x * canais + 1];
      rgba[o + 2] = atual[x * canais + 2];
      rgba[o + 3] = canais === 4 ? atual[x * canais + 3] : 255;
    }
    atual.copy(anterior);
  }
  return { largura, altura, rgba };
}
