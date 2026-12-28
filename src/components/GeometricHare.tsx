type GeometricHareProps = {
  position: number;
  rarity?: number;
  hopKey?: number;
};

export default function GeometricHare({ position, rarity = 0, hopKey = 0 }: GeometricHareProps) {
  const rarityScale = Math.max(0, Math.min(1, rarity));
  return (
    <div className="hare" style={{ left: `${position}%` }}>
      <svg
        key={hopKey}
        className={`hare-art${hopKey > 0 ? " hare-hop" : ""}`}
        style={{
          "--hop-height": `${-(10 + rarityScale * 30)}px`,
          "--hop-scale": String(1 + rarityScale * 0.16),
          "--glow-blur": `${4 + rarityScale * 14}px`,
          "--glow-opacity": String(0.1 + rarityScale * 0.45),
        } as React.CSSProperties}
        viewBox="0 0 120 90"
        role="img"
        aria-label="Geometric hare"
      >
        <polygon points="34,48 57,29 85,38 98,62 76,78 43,73" fill="#4D7C0F" stroke="#16161A" strokeWidth="4" />
        <polygon points="56,30 50,5 65,25" fill="#C27803" stroke="#16161A" strokeWidth="4" />
        <polygon points="73,32 82,8 88,38" fill="#C27803" stroke="#16161A" strokeWidth="4" />
        <polygon points="84,45 110,39 104,58 90,61" fill="#F6F3EC" stroke="#16161A" strokeWidth="4" />
        <circle cx="91" cy="46" r="3" fill="#16161A" />
        <path d="M52 72 L42 87 M76 76 L86 87" stroke="#16161A" strokeWidth="5" />
      </svg>
    </div>
  );
}
