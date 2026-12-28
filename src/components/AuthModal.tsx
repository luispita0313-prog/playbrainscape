import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAuth } from "../hooks/useAuth";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

export default function AuthModal({ open, onClose }: AuthModalProps) {
  const { authAvailable, signInWithEmail } = useAuth();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const emailRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    if (authAvailable) emailRef.current?.focus();
    else dialogRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [authAvailable, onClose, open]);

  if (!open) return null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setErrorMessage("");
    setSentTo("");
    const result = await signInWithEmail(email);
    if (result.error) {
      setErrorMessage(result.error);
    } else {
      setSentTo(email.trim());
    }
    setSubmitting(false);
  };

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section
        ref={dialogRef}
        className="modal-card auth-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        tabIndex={-1}
      >
        <button className="modal-close" type="button" onClick={onClose} aria-label="Close sign-in dialog">×</button>
        <p className="eyebrow">Your Golden Archive</p>
        <h2 id="auth-modal-title">Sign in with email</h2>
        <p>We’ll send you a secure magic link. Today’s free puzzles and your guest progress stay available either way.</p>
        {!authAvailable && (
          <p className="auth-feedback" role="status">
            Email sign-in is not configured in this build. You can keep playing as a guest.
          </p>
        )}
        {authAvailable && (
          <form className="auth-form" onSubmit={(event) => { void handleSubmit(event); }}>
            <label htmlFor="auth-email">Email address</label>
            <input
              ref={emailRef}
              id="auth-email"
              type="email"
              name="email"
              autoComplete="email"
              required
              value={email}
              disabled={submitting}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
            />
            <button className="primary-button" type="submit" disabled={submitting || !email.trim()}>
              {submitting ? "Sending link…" : "Send magic link"}
            </button>
          </form>
        )}
        {sentTo && (
          <p className="auth-feedback" role="status">
            Magic link sent to <strong>{sentTo}</strong>. Check your inbox to finish signing in.
          </p>
        )}
        {errorMessage && <p className="auth-feedback auth-error" role="alert">{errorMessage}</p>}
      </section>
    </div>
  );
}
