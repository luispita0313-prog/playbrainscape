type GeometricHareProps = {
  position: number;
  rarity?: number;
  hopKey?: number;
};

export default function GeometricHare({ position, rarity = 0, hopKey = 0 }: GeometricHareProps) {
  const rarityScale = Math.max(0, Math.min(1, rarity));
  const hopClass = hopKey > 0
    ? rarityScale >= 0.7 ? " animate-leap-hop-rare" : " animate-leap-hop"
    : "";
  return (
    <div className="hare" style={{ left: `${position}%` }}>
      <img
        src="/leap-hare.png"
        alt="Leap hare mascot"
        key={hopKey}
        className={`hare-art${hopClass}`}
        style={{
          "--glow-blur": `${4 + rarityScale * 14}px`,
          "--glow-opacity": String(0.1 + rarityScale * 0.45),
        } as React.CSSProperties}
      />
    </div>
  );
}
