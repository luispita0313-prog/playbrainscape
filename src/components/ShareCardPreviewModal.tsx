import { useEffect, useRef, useState } from "react";
import {
  copyOrDownloadShareCard,
  renderShareCardPng,
  type ShareCardAspect,
  type ShareCardPayload,
} from "../lib/shareCard";
import { shareText as copyTextToClipboard } from "../lib/share";

type Props = {
  open: boolean;
  onClose: () => void;
  payload: Omit<ShareCardPayload, "aspect">;
  shareText: string;
};

type CardStatus = "idle" | "loading" | "copied" | "downloaded" | "error";
type TextStatus = "idle" | "copying" | "copied" | "error";

export default function ShareCardPreviewModal({ open, onClose, payload, shareText }: Props) {
  const [aspect, setAspect] = useState<ShareCardAspect>("landscape");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);
  const [cardStatus, setCardStatus] = useState<CardStatus>("idle");
  const [textStatus, setTextStatus] = useState<TextStatus>("idle");
  const cardTimeout = useRef<number | null>(null);
  const textTimeout = useRef<number | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (cardTimeout.current !== null) window.clearTimeout(cardTimeout.current);
      if (textTimeout.current !== null) window.clearTimeout(textTimeout.current);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      setPreviewUrl(null);
      return;
    }

    let cancelled = false;
    let objectUrl: string | null = null;
    setPreviewUrl(null);
    setRendering(true);
    setCardStatus("idle");

    void renderShareCardPng({ ...payload, aspect })
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setPreviewUrl(objectUrl);
      })
      .catch((error: unknown) => {
        console.error("Could not render the share card preview.", error);
        if (!cancelled) setCardStatus("error");
      })
      .finally(() => {
        if (!cancelled) setRendering(false);
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [aspect, open, payload]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, open]);

  if (!open) return null;

  const copyCard = async () => {
    if (cardStatus === "loading") return;
    if (cardTimeout.current !== null) window.clearTimeout(cardTimeout.current);
    setCardStatus("loading");
    try {
      const result = await copyOrDownloadShareCard({ ...payload, aspect });
      if (mounted.current) setCardStatus(result);
    } catch (error) {
      console.error("Could not create the PlayBrainscape share card.", error);
      if (mounted.current) setCardStatus("error");
    } finally {
      if (mounted.current) {
        cardTimeout.current = window.setTimeout(() => setCardStatus("idle"), 2400);
      }
    }
  };

  const copyText = async () => {
    if (textStatus === "copying") return;
    if (textTimeout.current !== null) window.clearTimeout(textTimeout.current);
    setTextStatus("copying");
    try {
      await copyTextToClipboard(shareText);
      if (mounted.current) setTextStatus("copied");
    } catch {
      if (mounted.current) setTextStatus("error");
    } finally {
      if (mounted.current) {
        textTimeout.current = window.setTimeout(() => setTextStatus("idle"), 2200);
      }
    }
  };

  const cardLabel =
    cardStatus === "loading" ? "Rendering…" :
      cardStatus === "copied" ? "Card Copied ✓" :
        cardStatus === "downloaded" ? "PNG Downloaded ✓" :
          cardStatus === "error" ? "Try Again" : "Copy Card";
  const textLabel =
    textStatus === "copying" ? "Copying…" :
      textStatus === "copied" ? "Text Copied ✓" :
        textStatus === "error" ? "Copy Failed — Try Again" : "Copy Text";

  return (
    <div className="modal-backdrop share-preview-backdrop" onClick={onClose}>
      <section
        className="modal-card share-preview-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-preview-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button className="modal-close" type="button" onClick={onClose} aria-label="Close share card preview">×</button>
        <p className="eyebrow">Spoiler-free fingerprint</p>
        <h2 id="share-preview-title">Share result</h2>
        <div className="share-card-aspects" role="group" aria-label="Share card aspect ratio">
          <button type="button" aria-pressed={aspect === "landscape"} onClick={() => setAspect("landscape")}>
            Feed / OG · 1200 × 630
          </button>
          <button type="button" aria-pressed={aspect === "portrait"} onClick={() => setAspect("portrait")}>
            Stories · 1080 × 1350
          </button>
        </div>
        <div className={`share-preview-frame ${aspect}`} aria-live="polite">
          {rendering && !previewUrl
            ? <span>Rendering preview…</span>
            : previewUrl
              ? <img src={previewUrl} alt={`${payload.game} spoiler-free share card preview`} />
              : <span>Preview unavailable.</span>}
        </div>
        <div className="share-preview-actions">
          <button
            className="primary-button"
            type="button"
            onClick={() => void copyCard()}
            disabled={cardStatus === "loading" || rendering}
            aria-live="polite"
          >
            {cardLabel}
          </button>
          <button
            className="secondary-button"
            type="button"
            onClick={() => void copyText()}
            disabled={textStatus === "copying"}
            aria-live="polite"
          >
            {textLabel}
          </button>
        </div>
      </section>
    </div>
  );
}
