import { useEffect, useRef, useState, type FormEvent } from 'react';
import { SERVICE_OPTIONS } from '../data/rymaeData';
import { NEON_THEMES, useNeonTheme, type NeonThemeId } from '../context/NeonThemeContext';

const THEME_KEYS: NeonThemeId[] = ['lime', 'cyan', 'pink'];

const MAX_NAME_LENGTH = 120;
const MAX_EMAIL_LENGTH = 254;
const MAX_MESSAGE_LENGTH = 2000;
const EMAIL_PATTERN =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;
const ALLOWED_SERVICES = new Set<string>(SERVICE_OPTIONS.map((opt) => opt.value));

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement,
        opts: { sitekey: string; callback: (token: string) => void; 'expired-callback': () => void },
      ) => string;
      reset: (widgetId: string) => void;
    };
  }
}

interface ContactSectionProps {
  selectedService: string;
  onServiceChange: (service: string) => void;
  onOpenPrivacy: () => void;
}

export function ContactSection({
  selectedService,
  onServiceChange,
  onOpenPrivacy,
}: ContactSectionProps) {
  const { theme, setTheme } = useNeonTheme();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [turnstileSiteKey, setTurnstileSiteKey] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(
    null,
  );

  const turnstileRef = useRef<HTMLDivElement>(null);
  const turnstileWidgetId = useRef<string | null>(null);

  useEffect(() => {
    setFeedback(null);
    setFieldErrors({});
  }, [selectedService]);

  useEffect(() => {
    let active = true;
    fetch('/api/public-config', { credentials: 'same-origin' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { turnstileSiteKey?: string | null } | null) => {
        if (!active || !data?.turnstileSiteKey) return;
        setTurnstileSiteKey(data.turnstileSiteKey);
      })
      .catch(() => {
        // Optional Turnstile config unavailable; fallback cleanly
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!turnstileSiteKey || !turnstileRef.current) return;

    const mountWidget = () => {
      if (!turnstileRef.current || !window.turnstile || turnstileWidgetId.current) return;
      turnstileWidgetId.current = window.turnstile.render(turnstileRef.current, {
        sitekey: turnstileSiteKey,
        callback: (token: string) => setTurnstileToken(token),
        'expired-callback': () => setTurnstileToken(''),
      });
    };

    if (window.turnstile) {
      mountWidget();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.onload = mountWidget;
    document.head.appendChild(script);
  }, [turnstileSiteKey]);

  const trimmedName = name.trim();
  const trimmedEmail = email.trim();
  const trimmedMessage = message.trim();
  const hasSignal = Boolean(trimmedName || trimmedEmail || trimmedMessage);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedback(null);
    const nextErrors: Record<string, string> = {};

    if (!trimmedName || trimmedName.length < 2 || trimmedName.length > MAX_NAME_LENGTH) {
      nextErrors.name = 'Name must be between 2 and 120 characters.';
    }
    if (!trimmedEmail || trimmedEmail.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid work email address.';
    }
    if (!ALLOWED_SERVICES.has(selectedService)) {
      nextErrors.service = 'Please choose a valid service option.';
    }
    if (!trimmedMessage || trimmedMessage.length < 10 || trimmedMessage.length > MAX_MESSAGE_LENGTH) {
      nextErrors.message = 'Message must be between 10 and 2000 characters.';
    }
    if (!consentAccepted) {
      nextErrors.consentAccepted = 'Please accept the privacy notice before submitting.';
    }
    if (turnstileSiteKey && !turnstileToken) {
      nextErrors.turnstile = 'Please complete the human verification check.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setFeedback({
        type: 'error',
        text: 'Please review the highlighted fields before transmitting.',
      });
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const response = await fetch('/api/enquiries', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          service: selectedService,
          message: trimmedMessage,
          consentAccepted: true,
          website,
          turnstileToken,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        referenceId?: string;
        error?: string;
        fieldErrors?: Record<string, string>;
      };

      if (!response.ok) {
        if (payload.fieldErrors) {
          setFieldErrors(payload.fieldErrors);
        }
        setFeedback({
          type: 'error',
          text: payload.error || 'Could not submit your enquiry. Please check your details.',
        });
        if (turnstileWidgetId.current && window.turnstile) {
          window.turnstile.reset(turnstileWidgetId.current);
          setTurnstileToken('');
        }
        return;
      }

      setFeedback({
        type: 'success',
        text: `Transmission confirmed (Ref: ${payload.referenceId}). Thank you, ${trimmedName} — our team will reply within one business day.`,
      });
      setName('');
      setEmail('');
      setMessage('');
      setWebsite('');
      setConsentAccepted(false);
      if (turnstileWidgetId.current && window.turnstile) {
        window.turnstile.reset(turnstileWidgetId.current);
        setTurnstileToken('');
      }
    } catch {
      setFeedback({
        type: 'error',
        text: 'Network error while sending your brief. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="contact"
      className="bg-electric-violet halftone-light py-16 lg:py-24 px-4 lg:px-8 border-b-4 border-ink-black"
    >
      <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT: Pitch + Live Neon Transmission Preview */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div>
            <span className="inline-block font-label text-label-sm uppercase bg-ink-black text-[var(--neon-primary)] px-3 py-1 mb-3">
              FINAL PANEL // LIVE TRANSMISSION
            </span>
            <h2 className="font-display text-headline-lg-mobile sm:text-headline-lg uppercase text-comic-white mb-3">
              YOUR BUSINESS. READY FOR WHAT&apos;S NEXT.
            </h2>
            <p className="font-body text-body-md text-comic-white">
              Type your brief to preview your live neon dispatch in real time before transmitting.
            </p>
          </div>

          {/* Live Neon Preview Card (Synced with global Neon Theme) */}
          <div className="bg-near-black-violet text-comic-white border-4 border-[var(--neon-primary)] p-6 comic-shadow-ink-lg flex flex-col gap-4 transition-colors duration-150">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-electric-violet pb-3">
              <span className="font-label text-label-sm uppercase bg-[var(--neon-primary)] text-ink-black px-2.5 py-1 transition-colors duration-150">
                {hasSignal ? 'LIVE PREVIEW // SIGNAL LOCKED' : 'LIVE PREVIEW // STANDBY'}
              </span>
              <div
                className="flex items-center gap-1.5"
                role="group"
                aria-label="Global neon palette accent"
              >
                {THEME_KEYS.map((key) => {
                  const meta = NEON_THEMES[key];
                  const isActive = theme === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setTheme(key)}
                      title={`Switch app palette to ${meta.label}`}
                      aria-label={`Switch palette to ${meta.label}`}
                      aria-pressed={isActive}
                      className={`w-6 h-6 ${meta.swatchBgClass} border-2 cursor-pointer transition-transform duration-150 hover:scale-110 ${
                        isActive ? 'border-comic-white scale-110' : 'border-ink-black'
                      } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-comic-white`}
                    />
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2 font-label text-label-sm uppercase">
              <div className="flex items-center justify-between gap-2">
                <span className="text-violet-tint">SENDER:</span>
                <span className="text-[var(--neon-primary)] truncate">
                  {trimmedName || 'ANONYMOUS_ENTITY'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-violet-tint">CHANNEL:</span>
                <span className="text-[var(--neon-tertiary)] truncate">
                  {trimmedEmail || 'PENDING_SIGNAL'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-violet-tint">SERVICE:</span>
                <span className="bg-electric-violet text-comic-white px-2 py-0.5 truncate max-w-[65%]">
                  {selectedService.toUpperCase()}
                </span>
              </div>
            </div>

            <div className="border-l-4 border-[var(--neon-primary)] pl-4 py-1">
              <span className="font-label text-label-sm uppercase text-violet-tint block mb-1">
                DISPATCH PAYLOAD:
              </span>
              <p className="font-body text-body-md text-comic-white break-words">
                {trimmedMessage || 'Awaiting your brief...'}
              </p>
            </div>
          </div>
        </div>

        {/* RIGHT: Experimental Contact Form */}
        <div className="lg:col-span-7 bg-comic-white text-ink-black border-4 border-ink-black p-6 sm:p-8 comic-shadow-ink-lg">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-5" noValidate>
            {/* Hidden Honeypot Field for Bot Filtering */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="contact-website">Leave this field empty</label>
              <input
                id="contact-website"
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg uppercase">Name *</span>
              <input
                required
                type="text"
                name="name"
                maxLength={MAX_NAME_LENGTH}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                aria-invalid={Boolean(fieldErrors.name)}
                className="w-full px-4 py-3 bg-comic-white border-4 border-ink-black font-body text-body-md focus:outline-none focus-visible:ring-2 focus-visible:ring-electric-violet focus:bg-[var(--neon-primary)]"
              />
              {fieldErrors.name && (
                <span className="font-label text-label-sm text-ink-black bg-[var(--neon-secondary)] px-2 py-0.5">
                  {fieldErrors.name}
                </span>
              )}
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg uppercase">Work Email *</span>
              <input
                required
                type="email"
                name="email"
                maxLength={MAX_EMAIL_LENGTH}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                aria-invalid={Boolean(fieldErrors.email)}
                className="w-full px-4 py-3 bg-comic-white border-4 border-ink-black font-body text-body-md focus:outline-none focus-visible:ring-2 focus-visible:ring-electric-violet focus:bg-[var(--neon-primary)]"
              />
              {fieldErrors.email && (
                <span className="font-label text-label-sm text-ink-black bg-[var(--neon-secondary)] px-2 py-0.5">
                  {fieldErrors.email}
                </span>
              )}
            </label>

            <label className="sm:col-span-2 flex flex-col gap-1.5">
              <span className="font-label text-label-lg uppercase">
                Which service are you looking for?
              </span>
              <select
                name="transform"
                value={selectedService}
                onChange={(e) => {
                  const next = e.target.value;
                  if (ALLOWED_SERVICES.has(next)) {
                    onServiceChange(next);
                  }
                }}
                className="w-full px-4 py-3 bg-comic-white border-4 border-ink-black font-body text-body-md focus:outline-none focus-visible:ring-2 focus-visible:ring-electric-violet focus:bg-[var(--neon-primary)]"
              >
                {SERVICE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {fieldErrors.service && (
                <span className="font-label text-label-sm text-ink-black bg-[var(--neon-secondary)] px-2 py-0.5">
                  {fieldErrors.service}
                </span>
              )}
            </label>

            <label className="sm:col-span-2 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-lg uppercase">Message *</span>
                <span className="font-label text-label-sm text-ink-black/70 tabular-nums">
                  {message.length}/{MAX_MESSAGE_LENGTH}
                </span>
              </div>
              <textarea
                required
                name="message"
                rows={4}
                maxLength={MAX_MESSAGE_LENGTH}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us what you want to modernise..."
                aria-invalid={Boolean(fieldErrors.message)}
                className="w-full px-4 py-3 bg-comic-white border-4 border-ink-black font-body text-body-md focus:outline-none focus-visible:ring-2 focus-visible:ring-electric-violet focus:bg-[var(--neon-primary)]"
              />
              {fieldErrors.message && (
                <span className="font-label text-label-sm text-ink-black bg-[var(--neon-secondary)] px-2 py-0.5">
                  {fieldErrors.message}
                </span>
              )}
            </label>

            {/* Privacy Consent */}
            <div className="sm:col-span-2 flex flex-col gap-1.5">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                  className="mt-1 w-5 h-5 border-2 border-ink-black accent-electric-violet shrink-0"
                />
                <span className="font-body text-body-md text-ink-black">
                  I consent to RYMAE processing these enquiry details to respond to my request.{' '}
                  <button
                    type="button"
                    onClick={onOpenPrivacy}
                    className="underline font-bold text-electric-violet hover:text-ink-black cursor-pointer"
                  >
                    Read Privacy Notice
                  </button>
                </span>
              </label>
              {fieldErrors.consentAccepted && (
                <span className="font-label text-label-sm text-ink-black bg-[var(--neon-secondary)] px-2 py-0.5 self-start">
                  {fieldErrors.consentAccepted}
                </span>
              )}
            </div>

            {turnstileSiteKey && (
              <div className="sm:col-span-2 flex flex-col gap-1.5">
                <div ref={turnstileRef} />
                {fieldErrors.turnstile && (
                  <span className="font-label text-label-sm text-ink-black bg-[var(--neon-secondary)] px-2 py-0.5 self-start">
                    {fieldErrors.turnstile}
                  </span>
                )}
              </div>
            )}

            {feedback && (
              <div
                role="status"
                className={`sm:col-span-2 p-4 border-4 border-ink-black text-ink-black font-body text-body-md ${
                  feedback.type === 'error'
                    ? 'bg-[var(--neon-secondary)]'
                    : 'bg-[var(--neon-primary)]'
                }`}
              >
                {feedback.text}
              </div>
            )}

            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 px-7 py-4 bg-[var(--neon-secondary)] text-ink-black border-4 border-ink-black font-label text-label-lg uppercase comic-shadow-ink transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-violet"
              >
                <span>{submitting ? 'TRANSMITTING...' : 'SEND THE TRANSMISSION →'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
