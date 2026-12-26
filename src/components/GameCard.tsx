import type { CSSProperties } from "react";
import { Link } from "react-router-dom";

type GameCardProps = {
  title: string;
  description: string;
  to: string;
  accent: string;
  index: string;
  solved: boolean;
  icon: "orbit" | "alibi" | "leap";
};

export default function GameCard({ title, description, to, accent, index, solved, icon }: GameCardProps) {
  return (
    <Link
      className="game-card"
      to={to}
      style={{ "--accent": accent } as CSSProperties}
      aria-label={`${title}, ${solved ? "Solved" : "Unsolved"}`}
    >
      <div className="game-card-top">
        <span className="game-index">{index}</span>
        <span className={solved ? "game-status solved" : "game-status"}>
          {solved ? "Solved ✓" : "Unsolved"}
        </span>
      </div>
      <div className={`game-icon ${icon}`} aria-hidden="true">
        {icon === "orbit" && <><span>✦</span><i /><b /></>}
        {icon === "alibi" && <><span>?</span><i /><b /></>}
        {icon === "leap" && <><span>▲</span><i /><b /></>}
      </div>
      <h2>{title}</h2>
      <p>{description}</p>
      <span className="play-link">Play today <span aria-hidden="true">↗</span></span>
    </Link>
  );
}
