import type { StyleSignature } from "../lib/styleSignature";

export default function StyleSignatureBadge({ signature }: { signature: StyleSignature }) {
  return (
    <aside className="style-signature-badge" aria-label={`Style Signature: ${signature.label}`}>
      <span className="style-signature-kicker">Your Style Signature</span>
      <strong>{signature.label}</strong>
      <span>{signature.tagline}</span>
    </aside>
  );
}
