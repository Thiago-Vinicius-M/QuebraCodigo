import { TEXTURAS } from "../constantes.js";

// Layout de assets/byte/spritesheet/byte_spritesheet_info.txt: uma linha por direção, 4 quadros por estado.
const COLUNAS = 20;
const LINHA = { baixo: 0, cima: 1, lado: 2 };
const COLUNA_ESTADO = { parado: 0, rodando: 4, interagindo: 8, confuso: 12, danificado: 16 };

export const DIRECOES_BYTE = Object.keys(LINHA);

export function chaveAnimacaoByte(estado, direcao) {
  return `byte-${estado}-${direcao}`;
}

export function criarAnimacoesByte(anims) {
  for (const direcao of DIRECOES_BYTE) {
    const quadro = (estado, i) => ({ key: TEXTURAS.byte, frame: LINHA[direcao] * COLUNAS + COLUNA_ESTADO[estado] + i });
    const criar = (estado, config) => {
      const key = chaveAnimacaoByte(estado, direcao);
      if (!anims.exists(key)) anims.create({ key, ...config });
    };

    // Antena pulsando e uma piscada a cada ciclo (quadro 3).
    criar("parado", { frames: [0, 1, 2, 1, 0, 1, 2, 1, 0, 3].map((i) => quadro("parado", i)), frameRate: 4, repeat: -1 });
    // frameRate na velocidade máxima; o Byte escala com anims.timeScale conforme a rapidez.
    criar("rodando", { frames: [0, 1, 2, 3].map((i) => quadro("rodando", i)), frameRate: 14, repeat: -1 });
    criar("interagindo", { frames: [0, 1, 2, 3, 2, 1, 0].map((i) => quadro("interagindo", i)), frameRate: 12, repeat: 0 });
    // Reação a um comando incompleto (robo.andar() sem distância): toca duas vezes e volta ao estado anterior.
    criar("confuso", { frames: [0, 1, 2, 3].map((i) => quadro("confuso", i)), frameRate: 5, repeat: 1 });
    // Cabo partido soltando faíscas, em ritmo irregular para parecer defeito.
    criar("danificado", { frames: [0, 2, 0, 1, 0, 2, 3, 0, 0, 1].map((i) => quadro("danificado", i)), frameRate: 7, repeat: -1 });
  }
}
