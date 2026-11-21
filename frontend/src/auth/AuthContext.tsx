import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase, supabaseConfigured } from "../lib/supabase";

export type AppRole = "admin" | "bodega" | "supervisor" | "cliente";

export interface SystemUser {
  id_usuario: string;
  id_persona: number | null;
  rol_sistema: AppRole;
  activo: boolean;
  ultimo_acceso: string | null;
}

interface AuthState {
  loading: boolean;
  session: Session | null;
  user: User | null;
  systemUser: SystemUser | null;
  role: AppRole | null;
  displayName: string;
  accessDenied: boolean;
  profileError: string;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

function isAppRole(value: unknown): value is AppRole {
  return value === "admin" || value === "bodega" || value === "supervisor" || value === "cliente";
}

function getDisplayName(user: User | null) {
  const metadataName = user?.user_metadata?.full_name ?? user?.user_metadata?.name;
  return typeof metadataName === "string" && metadataName.trim()
    ? metadataName
    : user?.email ?? "";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [systemUser, setSystemUser] = useState<SystemUser | null>(null);
  const [accessDenied, setAccessDenied] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileRequest, setProfileRequest] = useState(0);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) setProfileError("No fue posible recuperar la sesión. Intenta de nuevo.");
      setSession(data.session);
      setLoading(false);
    }).catch(() => {
      if (!active) return;
      setProfileError("No fue posible recuperar la sesión. Intenta de nuevo.");
      setLoading(false);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setSystemUser(null);
      setProfileError("");
      setLoading(Boolean(nextSession));
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session) {
      setSystemUser(null);
      setLoading(false);
      return;
    }
    const client = supabase;
    if (!client) return;

    let active = true;
    setLoading(true);
    setProfileError("");
    setSystemUser(null);
    setAccessDenied(false);

    const loadSystemUser = async () => {
      const { data, error } = await client
        .from("usuario_sistema")
        .select("id_usuario, id_persona, rol_sistema, activo, ultimo_acceso")
        .eq("id_usuario", session.user.id)
        .eq("activo", true)
        .maybeSingle();

      if (!active) return;
      if (error) {
        setProfileError("No fue posible verificar tu acceso. Comprueba la conexión e inténtalo de nuevo.");
        setLoading(false);
        return;
      }

      if (!data || !data.activo || !isAppRole(data.rol_sistema)) {
        setAccessDenied(true);
        setLoading(false);
        await client.auth.signOut({ scope: "local" });
        return;
      }

      setSystemUser({
        id_usuario: data.id_usuario,
        id_persona: data.id_persona,
        rol_sistema: data.rol_sistema,
        activo: data.activo,
        ultimo_acceso: data.ultimo_acceso,
      });
      setAccessDenied(false);
      setLoading(false);

      const lastAccessedAt = new Date().toISOString();
      void client
        .from("usuario_sistema")
        .update({ ultimo_acceso: lastAccessedAt })
        .eq("id_usuario", session.user.id)
        .then(({ error: updateError }) => {
          if (!updateError) {
            setSystemUser((current) => current
              ? { ...current, ultimo_acceso: lastAccessedAt }
              : current);
          }
        }, () => undefined);
    };

    void loadSystemUser().catch(() => {
      if (!active) return;
      setProfileError("No fue posible verificar tu acceso. Comprueba la conexión e inténtalo de nuevo.");
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [session?.user.id, profileRequest]);

  const signIn = async (email: string, password: string) => {
    if (!supabase) throw new Error("La conexión de autenticación no está configurada.");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  const signOut = async () => {
    setAccessDenied(false);
    setProfileError("");
    if (supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    }
    setSession(null);
    setSystemUser(null);
  };

  const refreshProfile = useCallback(() => setProfileRequest((value) => value + 1), []);

  return (
    <AuthContext.Provider
      value={{
        loading,
        session,
        user: session?.user ?? null,
        systemUser,
        role: systemUser?.rol_sistema ?? null,
        displayName: getDisplayName(session?.user ?? null),
        accessDenied,
        profileError,
        signIn,
        signOut,
        refreshProfile,
      }}
    >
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
