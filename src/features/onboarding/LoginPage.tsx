import { useState } from "react";
import { authErrorMessage, useAuth } from "../../lib/auth";
import { Card, PageTitle } from "../../ui/bits";
import { Screen } from "../../ui/Screen";
import { g3 } from "../../ui/tone";

export const inputCls =
  "h-12 w-full rounded-2xl border-0 bg-ground px-3.5 text-[15px] text-ink font-[inherit] outline-offset-2 focus:outline-2 focus:outline-indigo";

export function LoginPage() {
  const { signInGoogle, signInEmail, signUpEmail } = useAuth();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    setError("");
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      console.error("Prijava:", e);
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-root">
      <Screen tone="indigo" heroHeight={260} withTabs={false}>
        <div className="pt-6">
          <div className="text-sm font-semibold text-[#E6E3FF]">
            Dobro došli u
          </div>
          <PageTitle>Smart porodica</PageTitle>
          <p className="mt-2 max-w-[300px] text-sm text-[#E6E3FF]">
            Dokumenti, rokovi i spisak za kupovinu, zajedno na svim telefonima u
            porodici.
          </p>
        </div>

        <Card delay={0.05} className="mt-6 flex flex-col gap-3">
          <button
            disabled={busy}
            onClick={() => run(signInGoogle)}
            className="press flex h-12 items-center justify-center gap-2.5 rounded-2xl border-2 border-line bg-white text-[15px] font-bold text-ink"
          >
            <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
              <path
                fill="#FFC107"
                d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
              />
              <path
                fill="#FF3D00"
                d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
              />
              <path
                fill="#4CAF50"
                d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"
              />
              <path
                fill="#1976D2"
                d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
              />
            </svg>
            Nastavi s Google nalogom
          </button>

          <div className="flex items-center gap-3 text-xs font-bold uppercase text-muted">
            <span className="h-px flex-1 bg-line" />
            ili emailom
            <span className="h-px flex-1 bg-line" />
          </div>

          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              void run(() =>
                mode === "in"
                  ? signInEmail(email, password)
                  : signUpEmail(name, email, password),
              );
            }}
          >
            {mode === "up" && (
              <label className="flex flex-col gap-1 text-[13px] font-semibold text-muted">
                Ime
                <input
                  className={inputCls}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  autoComplete="given-name"
                />
              </label>
            )}
            <label className="flex flex-col gap-1 text-[13px] font-semibold text-muted">
              Email
              <input
                className={inputCls}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </label>
            <label className="flex flex-col gap-1 text-[13px] font-semibold text-muted">
              Lozinka
              <input
                className={inputCls}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                autoComplete={
                  mode === "in" ? "current-password" : "new-password"
                }
              />
            </label>
            {error && (
              <p
                role="alert"
                className="m-0 rounded-xl bg-warn-bg px-3 py-2 text-sm font-semibold text-warn-fg"
              >
                {error}
              </p>
            )}
            <button
              disabled={busy}
              className={`${g3("indigo")} press h-12 rounded-2xl border-0 text-[15px] font-extrabold text-white`}
            >
              {mode === "in" ? "Prijavi se" : "Napravi nalog"}
            </button>
          </form>
          <button
            onClick={() => setMode(mode === "in" ? "up" : "in")}
            className="border-0 bg-transparent py-2 text-sm font-bold text-indigo"
          >
            {mode === "in"
              ? "Nemaš nalog? Napravi ga"
              : "Već imaš nalog? Prijavi se"}
          </button>
        </Card>
      </Screen>
    </div>
  );
}
