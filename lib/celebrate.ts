/** Dizi ya da sezon bitti: şehrin ışık renklerinde kısa havai fişek. Azaltılmış harekette hiç oynamaz. */
export async function celebrate() {
    const { default: confetti } = await import('canvas-confetti')
    void confetti({ particleCount: 90, spread: 75, origin: { y: 0.7 }, colors: ['#ffcf6b', '#ff7a45', '#fff3d1', '#8fb6ff'], disableForReducedMotion: true })
}
