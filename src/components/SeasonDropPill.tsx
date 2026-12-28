import { useEffect, useState } from "react";
import { getActiveSeasonAndDrop, getFallbackSeasonAndDrop } from "../lib/seasons";
import { localDateKey } from "../lib/storage";

export default function SeasonDropPill() {
  const date = localDateKey();
  const [seasonDrop, setSeasonDrop] = useState(() => ({
    date,
    ...getFallbackSeasonAndDrop(date),
  }));
  const current = seasonDrop.date === date ? seasonDrop : {
    date,
    ...getFallbackSeasonAndDrop(date),
  };

  useEffect(() => {
    let active = true;
    void getActiveSeasonAndDrop(date).then((value) => {
      if (active) setSeasonDrop({ date, ...value });
    });
    return () => {
      active = false;
    };
  }, [date]);

  return (
    <span
      className="season-drop-pill"
      aria-label={`${current.seasonLabel} season · ${current.dropType} drop`}
      title={`${current.seasonLabel} · ${current.dropType} Drop`}
    >
      <span className="season-drop-label">{current.seasonLabel}</span>
      <span className="season-drop-separator" aria-hidden="true">·</span>
      <span>{current.dropType} Drop</span>
    </span>
  );
}
