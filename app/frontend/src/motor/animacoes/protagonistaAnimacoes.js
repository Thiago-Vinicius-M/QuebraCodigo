import { TEXTURAS } from "../constantes.js";

// Layout de assets/protagonista/spritesheet/protagonista_spritesheet_info.txt: uma linha por direção, 4 quadros por estado.
const COLUNAS = 16;
const LINHA = { baixo: 0, cima: 1, lado: 2 };
const COLUNA_ESTADO = { parado: 0, andando: 4, interagindo: 8, surpreso: 12 };

export function chaveAnimacaoProtagonista(estado, direcao) {
  return `protagonista-${estado}-${direcao}`;
}

export function criarAnimacoesProtagonista(anims) {
  for (const direcao of Object.keys(LINHA)) {
    const quadro = (estado, i) => ({ key: TEXTURAS.protagonista, frame: LINHA[direcao] * COLUNAS + COLUNA_ESTADO[estado] + i });
    const criar = (estado, config) => {
      const key = chaveAnimacaoProtagonista(estado, direcao);
      if (!anims.exists(key)) anims.create({ key, ...config });
    };

    // Respiração lenta com uma piscada no fim do ciclo.
    criar("parado", { frames: [0, 1, 2, 2, 1, 0, 0, 3].map((i) => quadro("parado", i)), frameRate: 4, repeat: -1 });
    criar("andando", { frames: [0, 1, 2, 3].map((i) => quadro("andando", i)), frameRate: 9, repeat: -1 });
    // Digitando no terminal do ombro do Byte.
    criar("interagindo", { frames: [0, 1, 0, 1, 2, 3, 2, 3].map((i) => quadro("interagindo", i)), frameRate: 10, repeat: 0 });
    // O susto do esbarrão.
    criar("surpreso", { frames: [0, 1, 2, 3, 0].map((i) => quadro("surpreso", i)), frameRate: 12, repeat: 0 });
  }
}
