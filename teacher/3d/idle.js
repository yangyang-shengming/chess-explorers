// Stable phase per square, so selecting a piece doesn't restart the whole army.
export function breath(square, seconds) {
  const seed = (square.charCodeAt(0)-97)*8 + Number(square[1]);
  const phase = seed * 2.39996 + seconds*(1.58 + (seed*17 % 13)*.038);
  return .86*Math.sin(phase) + .14*Math.sin(2*phase-.65);
}

export function restPose(piece, amount) {
  if (piece.userData.breathe) {
    // The soldier's boots stay planted while the chest and arms move.
    piece.userData.breathe(amount);
    return;
  }
  // The origin is on the board. Breathe vertically, keeping the foot fixed.
  piece.scale.y=1 + amount*(piece.userData.pose ? .025 : .016);
  if (piece.userData.pose) {
    for (const mesh of piece.children) {
      if (mesh.morphTargetInfluences) mesh.morphTargetInfluences[0]=.055*amount;
    }
  }
}
