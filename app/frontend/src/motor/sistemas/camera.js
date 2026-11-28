// Câmera presa ao tamanho do mapa, seguindo o alvo com suavização. A zona morta deixa o alvo andar um pouco
// no centro da tela sem a câmera se mexer, o que evita tremer a cada pequeno ajuste.
export function configurarCamera(cena, alvo, larguraMundo, alturaMundo) {
  const camera = cena.cameras.main;
  camera.setBounds(0, 0, larguraMundo, alturaMundo);
  camera.startFollow(alvo, true, 0.12, 0.12);
  camera.setDeadzone(camera.width * 0.2, camera.height * 0.2);
  return camera;
}
