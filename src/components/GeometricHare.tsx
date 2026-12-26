type GeometricHareProps = {
  position: number;
};

export default function GeometricHare({ position }: GeometricHareProps) {
  return (
    <svg
      className="hare"
      style={{ left: `${position}%` }}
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
  );
}
