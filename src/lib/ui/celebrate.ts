export type TipoCelebracion = "quiz" | "modulo";

// Paleta del sistema (naranja de marca, verde de éxito, oscuro y ámbar)
const COLORES = ["#F05A28", "#FB923C", "#10B981", "#121316", "#FBBF24"];

export async function celebrate(tipo: TipoCelebracion = "quiz"): Promise<void> {
  // Se importa aquí para que no se cargue en el servidor ni en el primer render
  const { default: confetti } = await import("canvas-confetti");

  // disableForReducedMotion: respeta a quien tiene desactivadas las animaciones
  const base = { colors: COLORES, disableForReducedMotion: true } as const;

  if (tipo === "quiz") {
    // Una sola ráfaga, discreta
    confetti({ ...base, particleCount: 90, spread: 70, origin: { y: 0.7 } });
    return;
  }

  // Módulo completado: dos cañones laterales durante ~1,5 segundos
  const fin = Date.now() + 1500;

  const cuadro = () => {
    confetti({ ...base, particleCount: 4, angle: 60, spread: 55, origin: { x: 0, y: 0.8 } });
    confetti({ ...base, particleCount: 4, angle: 120, spread: 55, origin: { x: 1, y: 0.8 } });
    if (Date.now() < fin) requestAnimationFrame(cuadro);
  };

  cuadro();
}
