import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase, supabaseConfigured } from "../lib/supabase";
import { apiFetch } from "../lib/api";

type AppRole = "admin" | "supervisor" | "bodega";

interface AuthState {
  loading: boolean;
  roleLoading: boolean;
  session: Awaited<ReturnType<NonNullable<typeof supabase>["auth"]["getSession"]>>["data"]["session"] | null;
  role: AppRole | null;
  displayName: string;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [roleLoading, setRoleLoading] = useState(true);
  const [session, setSession] = useState<AuthState["session"]>(null);
  const [role, setRole] = useState<AppRole | null>(null);
  const [displayName, setDisplayName] = useState("");

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      setRoleLoading(false);
      return;
    }

    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setRole(null);
      setDisplayName(nextSession?.user.email ?? "");
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session) {
      setRole(null);
      setDisplayName("");
      setRoleLoading(false);
      return;
    }

    setRoleLoading(true);
    setDisplayName(session.user.email ?? "");
    apiFetch("/auth/me")
      .then((profile) => setRole(profile.role ?? null))
      .catch(() => setRole(null))
      .finally(() => setRoleLoading(false));
  }, [session]);

  const signIn = async (email: string, password: string) => {
    if (!supabase) throw new Error("Configure Supabase antes de iniciar sesión.");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  const signOut = async () => {
    if (supabase) await supabase.auth.signOut();
    setSession(null);
    setRole(null);
  };

  return (
    <AuthContext.Provider value={{ loading, roleLoading, session, role, displayName, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return value;
}

export { supabaseConfigured };
