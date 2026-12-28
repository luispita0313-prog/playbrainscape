import GameCard from "../components/GameCard";
import NextDropCountdown from "../components/NextDropCountdown";
import { useProgress } from "../lib/progress";

export default function Index() {
  const { isSolvedToday } = useProgress();
  const dailySetComplete = isSolvedToday("orbit") && isSolvedToday("alibi") && isSolvedToday("leap");
  return (
    <section className="hub">
      <div className="eyebrow">Daily mind games · issue 012</div>
      <h1>Make room<br /><em>for wonder.</em></h1>
      <p className="hub-intro">Three small challenges. A brighter daily ritual.</p>
      <div className="hub-ritual">
        <NextDropCountdown />
        {dailySetComplete && <span className="daily-set-complete" role="status">Daily Set Complete ✓</span>}
      </div>
      <div className="game-grid">
        <GameCard
          title="Orbit"
          description="Place the stars. Keep them apart."
          to="/orbit"
          accent="#E05A47"
          index="01"
          solved={isSolvedToday("orbit")}
          icon="orbit"
        />
        <GameCard
          title="Alibi"
          description="Read the clues. Find the one who did it."
          to="/alibi"
          accent="#2B6CB0"
          index="02"
          solved={isSolvedToday("alibi")}
          icon="alibi"
        />
        <GameCard
          title="Leap"
          description="Seven quick rounds. One nimble hare."
          to="/leap"
          accent="#4D7C0F"
          index="03"
          solved={isSolvedToday("leap")}
          icon="leap"
        />
      </div>
    </section>
  );
}
