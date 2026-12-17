import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Lock, LogOut, ShieldAlert, ShieldCheck, X } from 'lucide-react';

interface AdminStatus {
  setupRequired: boolean;
  authenticated: boolean;
  adminEmail: string | null;
  csrfToken: string | null;
}

interface EnquiryItem {
  id: string;
  name: string;
  email: string;
  service: string;
  message: string;
  status: 'new' | 'reviewed' | 'archived';
  created_at: string;
}

interface SecurityEventItem {
  id: string;
  timestamp: string;
  request_id: string;
  event_type: string;
  severity: string;
  endpoint: string;
  status_code: number;
  alert_triggered: number;
  detail: string;
}

interface AuditLogItem {
  id: string;
  actor_id: string;
  action: string;
  target_id: string | null;
  detail: string;
  created_at: string;
}

interface AdminPortalModalProps {
  open: boolean;
  onClose: () => void;
}

type AdminTab = 'enquiries' | 'security' | 'audit';

export function AdminPortalModal({ open, onClose }: AdminPortalModalProps) {
  const [status, setStatus] = useState<AdminStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // Setup state
  const [setupMfa, setSetupMfa] = useState<{ mfaSecret: string; otpauthUri: string } | null>(null);
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupTotp, setSetupTotp] = useState('');

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginTotp, setLoginTotp] = useState('');

  // Dashboard state
  const [activeTab, setActiveTab] = useState<AdminTab>('enquiries');
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [events, setEvents] = useState<SecurityEventItem[]>([]);
  const [eventSummary, setEventSummary] = useState<{ totalEvents: number; alertsCount: number }>({
    totalEvents: 0,
    alertsCount: 0,
  });
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);

  const loadDashboardData = useCallback(async () => {
    const [enqRes, secRes, audRes] = await Promise.all([
      fetch('/api/admin/enquiries', { credentials: 'same-origin' }),
      fetch('/api/admin/security-events', { credentials: 'same-origin' }),
      fetch('/api/admin/audit-logs', { credentials: 'same-origin' }),
    ]);

    if (enqRes.ok) {
      const data = (await enqRes.json()) as { enquiries: EnquiryItem[] };
      setEnquiries(data.enquiries || []);
    }
    if (secRes.ok) {
      const data = (await secRes.json()) as {
        summary: { totalEvents: number; alertsCount: number };
        events: SecurityEventItem[];
      };
      setEventSummary(data.summary || { totalEvents: 0, alertsCount: 0 });
      setEvents(data.events || []);
    }
    if (audRes.ok) {
      const data = (await audRes.json()) as { logs: AuditLogItem[] };
      setAuditLogs(data.logs || []);
    }
  }, []);

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/status', { credentials: 'same-origin' });
      if (!res.ok) {
        setError('Unable to check admin status.');
        return;
      }
      const next = (await res.json()) as AdminStatus;
      setStatus(next);
      if (next.authenticated) {
        await loadDashboardData();
      }
    } catch {
      setError('Network error connecting to server.');
    } finally {
      setLoading(false);
    }
  }, [loadDashboardData]);

  useEffect(() => {
    if (!open) return;
    fetchStatus();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, fetchStatus, onClose]);

  if (!open) return null;

  const handleInitMfa = async () => {
    setError(null);
    setInfo(null);
    try {
      const res = await fetch('/api/admin/setup/init', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = (await res.json()) as {
        mfaSecret?: string;
        otpauthUri?: string;
        error?: string;
      };
      if (!res.ok || !data.mfaSecret || !data.otpauthUri) {
        setError(data.error || 'Could not initialize MFA setup.');
        return;
      }
      setSetupMfa({ mfaSecret: data.mfaSecret, otpauthUri: data.otpauthUri });
    } catch {
      setError('Network error initializing MFA setup.');
    }
  };

  const handleCompleteSetup = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    try {
      const res = await fetch('/api/admin/setup/complete', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: setupEmail,
          password: setupPassword,
          totpCode: setupTotp,
        }),
      });
      const data = (await res.json()) as {
        authenticated?: boolean;
        adminEmail?: string;
        csrfToken?: string;
        error?: string;
      };
      if (!res.ok || !data.authenticated) {
        setError(data.error || 'Setup failed.');
        return;
      }
      setSetupPassword('');
      setSetupTotp('');
      setSetupMfa(null);
      setStatus({
        setupRequired: false,
        authenticated: true,
        adminEmail: data.adminEmail || setupEmail,
        csrfToken: data.csrfToken || null,
      });
      setInfo('Administrator account claimed and MFA verified.');
      await loadDashboardData();
    } catch {
      setError('Network error completing setup.');
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword,
          totpCode: loginTotp,
        }),
      });
      const data = (await res.json()) as {
        authenticated?: boolean;
        adminEmail?: string;
        csrfToken?: string;
        error?: string;
      };
      if (!res.ok || !data.authenticated) {
        setError(data.error || 'Sign-in failed.');
        return;
      }
      setLoginPassword('');
      setLoginTotp('');
      setStatus({
        setupRequired: false,
        authenticated: true,
        adminEmail: data.adminEmail || loginEmail,
        csrfToken: data.csrfToken || null,
      });
      await loadDashboardData();
    } catch {
      setError('Network error signing in.');
    }
  };

  const handleUpdateEnquiryStatus = async (id: string, nextStatus: EnquiryItem['status']) => {
    if (!status?.csrfToken) return;
    setError(null);
    try {
      const res = await fetch(`/api/admin/enquiries/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': status.csrfToken,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error || 'Could not update enquiry status.');
        return;
      }
      await loadDashboardData();
    } catch {
      setError('Network error updating enquiry.');
    }
  };

  const handleLogout = async (revokeAll = false) => {
    if (!status?.csrfToken) return;
    setError(null);
    try {
      await fetch(revokeAll ? '/api/admin/sessions/revoke-all' : '/api/admin/logout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': status.csrfToken,
        },
        body: JSON.stringify({}),
      });
      setEnquiries([]);
      setEvents([]);
      setAuditLogs([]);
      setStatus({
        setupRequired: false,
        authenticated: false,
        adminEmail: null,
        csrfToken: null,
      });
      setInfo(revokeAll ? 'All active sessions revoked.' : 'Signed out.');
    } catch {
      setError('Network error signing out.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink-black/85 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-comic-white text-ink-black border-4 border-ink-black comic-shadow-violet max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <header className="flex items-start justify-between gap-4 p-5 bg-near-black-violet text-comic-white border-b-4 border-ink-black shrink-0">
          <div className="flex items-center gap-3">
            <Lock className="w-6 h-6 text-[var(--neon-primary)] shrink-0" aria-hidden="true" />
            <div>
              <span className="font-label text-label-sm uppercase text-[var(--neon-primary)] block">
                RESTRICTED CONSOLE // ADMIN + MFA
              </span>
              <h2 id="admin-modal-title" className="font-display text-headline-md uppercase">
                RYMAE ADMIN PORTAL
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin portal"
            className="inline-flex items-center justify-center w-10 h-10 bg-[var(--neon-primary)] text-ink-black border-2 border-ink-black cursor-pointer hover:bg-[var(--neon-secondary)] transition-colors shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-5">
          {error && (
            <div
              role="alert"
              className="p-3 border-4 border-ink-black bg-[var(--neon-secondary)] text-ink-black font-body text-body-md"
            >
              {error}
            </div>
          )}
          {info && (
            <div
              role="status"
              className="p-3 border-4 border-ink-black bg-[var(--neon-primary)] text-ink-black font-body text-body-md"
            >
              {info}
            </div>
          )}

          {loading && !status && (
            <p className="font-label text-label-sm uppercase">Checking security status...</p>
          )}

          {/* FIRST-RUN ADMIN SETUP (NO PUBLIC SIGNUP) */}
          {status?.setupRequired && !status.authenticated && (
            <div className="flex flex-col gap-4">
              <div className="p-4 bg-near-black-violet text-comic-white border-4 border-ink-black">
                <p className="font-label text-label-sm uppercase text-[var(--neon-primary)] mb-1">
                  ONE-TIME ADMINISTRATOR CLAIM
                </p>
                <p className="font-body text-body-md">
                  No administrator exists yet. Enroll an authenticator app (TOTP MFA) and choose a
                  strong password (12+ chars with upper, lower, number, and symbol). This locks
                  permanently once claimed.
                </p>
              </div>

              {!setupMfa ? (
                <button
                  type="button"
                  onClick={handleInitMfa}
                  className="self-start px-5 py-3 bg-[var(--neon-primary)] text-ink-black border-4 border-ink-black font-label text-label-lg uppercase comic-shadow-ink cursor-pointer"
                >
                  GENERATE MFA SECRET ↗
                </button>
              ) : (
                <form onSubmit={handleCompleteSetup} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2 p-4 bg-deep-purple text-comic-white border-4 border-ink-black flex flex-col gap-2">
                    <span className="font-label text-label-sm uppercase text-[var(--neon-primary)]">
                      STEP 1 — ADD SECRET TO AUTHENTICATOR APP
                    </span>
                    <code className="font-label text-label-sm bg-near-black-violet px-3 py-2 border border-electric-violet break-all select-all">
                      {setupMfa.mfaSecret}
                    </code>
                    <span className="font-body text-body-md text-violet-tint break-all text-xs">
                      URI: {setupMfa.otpauthUri}
                    </span>
                  </div>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm uppercase">Admin Email *</span>
                    <input
                      required
                      type="email"
                      value={setupEmail}
                      onChange={(e) => setSetupEmail(e.target.value)}
                      placeholder="admin@company.com"
                      className="px-3 py-2.5 border-4 border-ink-black bg-comic-white font-body text-body-md"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm uppercase">6-Digit MFA Code *</span>
                    <input
                      required
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={setupTotp}
                      onChange={(e) => setSetupTotp(e.target.value)}
                      placeholder="123456"
                      className="px-3 py-2.5 border-4 border-ink-black bg-comic-white font-label text-body-md"
                    />
                  </label>
                  <label className="sm:col-span-2 flex flex-col gap-1">
                    <span className="font-label text-label-sm uppercase">
                      Strong Password (12+ chars, upper/lower/number/symbol) *
                    </span>
                    <input
                      required
                      type="password"
                      minLength={12}
                      maxLength={128}
                      value={setupPassword}
                      onChange={(e) => setSetupPassword(e.target.value)}
                      className="px-3 py-2.5 border-4 border-ink-black bg-comic-white font-body text-body-md"
                    />
                  </label>
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      className="px-6 py-3 bg-[var(--neon-secondary)] text-ink-black border-4 border-ink-black font-label text-label-lg uppercase comic-shadow-ink cursor-pointer"
                    >
                      CLAIM ADMIN &amp; VERIFY MFA →
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* ADMIN SIGN IN */}
          {status && !status.setupRequired && !status.authenticated && (
            <form onSubmit={handleLogin} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 p-3 bg-deep-purple text-comic-white border-2 border-ink-black font-body text-body-md">
                Authorized administrators only. Sign in with your password and authenticator MFA
                code. Repeated failures trigger automatic account lockout.
              </div>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm uppercase">Admin Email *</span>
                <input
                  required
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="px-3 py-2.5 border-4 border-ink-black bg-comic-white font-body text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm uppercase">6-Digit MFA Code *</span>
                <input
                  required
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={loginTotp}
                  onChange={(e) => setLoginTotp(e.target.value)}
                  placeholder="123456"
                  className="px-3 py-2.5 border-4 border-ink-black bg-comic-white font-label text-body-md"
                />
              </label>
              <label className="sm:col-span-2 flex flex-col gap-1">
                <span className="font-label text-label-sm uppercase">Password *</span>
                <input
                  required
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="px-3 py-2.5 border-4 border-ink-black bg-comic-white font-body text-body-md"
                />
              </label>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="px-6 py-3 bg-[var(--neon-primary)] text-ink-black border-4 border-ink-black font-label text-label-lg uppercase comic-shadow-ink cursor-pointer"
                >
                  SIGN IN TO CONSOLE →
                </button>
              </div>
            </form>
          )}

          {/* AUTHENTICATED ADMIN CONSOLE */}
          {status?.authenticated && (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b-4 border-ink-black">
                <div className="flex items-center gap-2 font-label text-label-sm uppercase">
                  <ShieldCheck className="w-5 h-5 text-electric-violet" aria-hidden="true" />
                  <span>SIGNED IN AS {status.adminEmail}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleLogout(true)}
                    className="px-3 py-1.5 bg-comic-white border-2 border-ink-black font-label text-label-sm uppercase hover:bg-[var(--neon-secondary)] cursor-pointer"
                  >
                    REVOKE ALL SESSIONS
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLogout(false)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-ink-black text-[var(--neon-primary)] border-2 border-ink-black font-label text-label-sm uppercase cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    <span>SIGN OUT</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2" role="tablist">
                {(
                  [
                    { id: 'enquiries', label: `ENQUIRIES (${enquiries.length})` },
                    {
                      id: 'security',
                      label: `SECURITY MONITOR (${eventSummary.alertsCount} ALERTS)`,
                    },
                    { id: 'audit', label: `AUDIT LOG (${auditLogs.length})` },
                  ] as { id: AdminTab; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3.5 py-2 border-2 border-ink-black font-label text-label-sm uppercase cursor-pointer ${
                      activeTab === tab.id
                        ? 'bg-[var(--neon-primary)] text-ink-black'
                        : 'bg-near-black-violet text-comic-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {activeTab === 'enquiries' && (
                <div className="flex flex-col gap-3">
                  {enquiries.length === 0 ? (
                    <p className="font-body text-body-md">No enquiries recorded yet.</p>
                  ) : (
                    enquiries.map((item) => (
                      <div
                        key={item.id}
                        className="p-4 border-4 border-ink-black bg-comic-white flex flex-col gap-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="font-label text-label-sm uppercase">
                            <span className="bg-ink-black text-[var(--neon-primary)] px-2 py-0.5 mr-2">
                              {item.id}
                            </span>
                            <span>{item.service}</span>
                          </div>
                          <select
                            aria-label={`Status for ${item.id}`}
                            value={item.status}
                            onChange={(e) =>
                              handleUpdateEnquiryStatus(
                                item.id,
                                e.target.value as EnquiryItem['status'],
                              )
                            }
                            className="px-2 py-1 border-2 border-ink-black font-label text-label-sm uppercase bg-comic-white"
                          >
                            <option value="new">NEW</option>
                            <option value="reviewed">REVIEWED</option>
                            <option value="archived">ARCHIVED</option>
                          </select>
                        </div>
                        <p className="font-body text-body-md font-bold">
                          {item.name} · {item.email}
                        </p>
                        <p className="font-body text-body-md">{item.message}</p>
                        <span className="font-label text-label-sm text-ink-black/70">
                          {new Date(item.created_at).toLocaleString()}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'security' && (
                <div className="flex flex-col gap-3">
                  <div className="p-3 bg-near-black-violet text-comic-white border-2 border-ink-black flex items-center justify-between font-label text-label-sm uppercase">
                    <span className="inline-flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-[var(--neon-secondary)]" aria-hidden="true" />
                      TOTAL EVENTS (30D): {eventSummary.totalEvents}
                    </span>
                    <span className="text-[var(--neon-primary)]">
                      ACTIVE ALERTS: {eventSummary.alertsCount}
                    </span>
                  </div>
                  {events.length === 0 ? (
                    <p className="font-body text-body-md">No security events logged yet.</p>
                  ) : (
                    events.map((ev) => (
                      <div
                        key={ev.id}
                        className="p-3 border-2 border-ink-black bg-comic-white flex flex-col gap-1 font-label text-label-sm"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span>
                            {ev.event_type} · {ev.endpoint} ({ev.status_code})
                          </span>
                          <span
                            className={`px-2 py-0.5 border border-ink-black uppercase ${
                              ev.alert_triggered
                                ? 'bg-[var(--neon-secondary)] text-ink-black'
                                : 'bg-[var(--neon-primary)] text-ink-black'
                            }`}
                          >
                            {ev.alert_triggered ? 'ALERT' : ev.severity}
                          </span>
                        </div>
                        <p className="font-body text-body-md">{ev.detail}</p>
                        <span className="text-ink-black/70">
                          {ev.timestamp} · Req {ev.request_id.slice(0, 8)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'audit' && (
                <div className="flex flex-col gap-2">
                  {auditLogs.length === 0 ? (
                    <p className="font-body text-body-md">No admin audit actions recorded yet.</p>
                  ) : (
                    auditLogs.map((log) => (
                      <div
                        key={log.id}
                        className="p-3 border-2 border-ink-black bg-comic-white flex flex-wrap items-center justify-between gap-2 font-label text-label-sm"
                      >
                        <div>
                          <span className="bg-ink-black text-[var(--neon-primary)] px-2 py-0.5 mr-2">
                            {log.action}
                          </span>
                          <span>{log.detail}</span>
                        </div>
                        <span className="text-ink-black/70">{log.created_at}</span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
