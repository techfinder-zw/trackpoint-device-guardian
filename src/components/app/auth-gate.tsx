import {
  createContext,
  useContext,
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import { Database, Loader2, Radar } from "lucide-react";
import { getSupabase, isBackendConfigured } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface AuthCtx {
  email: string | null;
  signOut: () => Promise<void>;
}
const Ctx = createContext<AuthCtx>({ email: null, signOut: async () => {} });
export const useAuth = () => useContext(Ctx);

/** Renders children only for a signed-in owner; otherwise the sign-in screen. */
export function AuthGate({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) {
      setLoading(false);
      return;
    }
    void sb.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data } = sb.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      if (!s) qc.clear();
    });
    return () => data.subscription.unsubscribe();
  }, [qc]);

  if (!isBackendConfigured) return <BackendMissing />;
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!session) return <SignIn />;

  const signOut = async () => {
    await getSupabase()?.auth.signOut();
  };
  return (
    <Ctx.Provider value={{ email: session.user.email ?? null, signOut }}>{children}</Ctx.Provider>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-8">
        <div className="mb-6 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Radar className="h-5 w-5" />
          </span>
          <span className="text-lg font-semibold tracking-tight">TrackPoint</span>
        </div>
        {children}
      </div>
    </div>
  );
}

function SignIn() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "info"; text: string } | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb) return;
    setBusy(true);
    setMsg(null);
    const res =
      mode === "in"
        ? await sb.auth.signInWithPassword({ email, password })
        : await sb.auth.signUp({
            email,
            password,
            options: { emailRedirectTo: window.location.origin },
          });
    setBusy(false);
    if (res.error) setMsg({ tone: "error", text: res.error.message });
    else if (mode === "up" && !res.data.session)
      setMsg({ tone: "info", text: "Account created. Confirm the email we sent, then sign in." });
  };

  return (
    <Shell>
      <h1 className="text-xl font-semibold">
        {mode === "in" ? "Owner sign-in" : "Create the owner account"}
      </h1>
      <p className="mb-6 mt-1 text-sm text-muted-foreground">
        Private device tracking. Only the owner can see these devices.
      </p>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete={mode === "in" ? "current-password" : "new-password"}
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {msg && (
          <p className={msg.tone === "error" ? "text-sm text-destructive" : "text-sm text-info"}>
            {msg.text}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {mode === "in" ? "Sign in" : "Create account"}
        </Button>
      </form>
      <button
        type="button"
        className="mt-4 w-full text-center text-xs text-muted-foreground hover:text-foreground"
        onClick={() => {
          setMode(mode === "in" ? "up" : "in");
          setMsg(null);
        }}
      >
        {mode === "in"
          ? "First time? Create the owner account"
          : "Already have an account? Sign in"}
      </button>
    </Shell>
  );
}

function BackendMissing() {
  return (
    <Shell>
      <div className="mb-3 flex items-center gap-2 font-semibold">
        <Database className="h-4 w-4" />
        Backend not connected
      </div>
      <p className="text-sm text-muted-foreground">
        TrackPoint stores devices and locations in Lovable Cloud. Enable Cloud for this project in
        Lovable and apply
        <code className="mx-1 rounded bg-muted px-1">docs/trackpoint-schema.sql</code>, then reload.
      </p>
    </Shell>
  );
}
