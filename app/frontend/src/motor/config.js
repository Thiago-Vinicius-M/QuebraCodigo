import * as Phaser from "phaser";
import { ALTURA_TELA, LARGURA_TELA } from "./constantes.js";
import PreloadScene from "./cenas/PreloadScene.js";
import OficinaScene from "./cenas/OficinaScene.js";
import LicaoScene from "./cenas/LicaoScene.js";

export function criarConfig({ parent, debug = false }) {
  return {
    type: Phaser.AUTO,
    parent,
    width: LARGURA_TELA,
    height: ALTURA_TELA,
    backgroundColor: "#030509", // mesmo tom das bordas dos mapas e das faixas da página
    // Sem suavização e com coordenadas inteiras: sprites em pixel art não borram ao escalar.
    pixelArt: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: "arcade",
      arcade: {
        gravity: { x: 0, y: 0 }, // vista de cima: nada cai
        debug,
      },
    },
    scene: [PreloadScene, OficinaScene, LicaoScene],
  };
}
