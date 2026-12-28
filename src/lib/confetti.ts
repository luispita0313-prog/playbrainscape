import confetti from "canvas-confetti";

export function triggerEditorialWinConfetti(): void {
  if (
    typeof window === "undefined" ||
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  ) {
    return;
  }

  void confetti({
    particleCount: 70,
    spread: 65,
    origin: { y: 0.65 },
    colors: ["#16161A", "#E05A47", "#2B6CB0", "#4D7C0F", "#F6F3EC"],
  });
}
