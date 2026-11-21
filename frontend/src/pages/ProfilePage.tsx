import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, type AppRole } from "../auth/AuthContext";
import { supabase } from "../lib/supabase";

interface PersonName {
  nombre: string;
  apellido1: string | null;
  apellido2: string | null;
}

const roleLabels: Record<AppRole, string> = {
  admin: "Administrador",
  bodega: "Bodega",
  supervisor: "Supervisor",
  cliente: "Cliente",
};

function formatDate(value: string | null) {
  if (!value) return "No disponible";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("es");
}

export default function ProfilePage() {
  const { user, role, systemUser, signOut } = useAuth();
  const navigate = useNavigate();
  const [person, setPerson] = useState<PersonName | null>(null);
  const [personLoading, setPersonLoading] = useState(false);
  const [personError, setPersonError] = useState("");
  const [personRequest, setPersonRequest] = useState(0);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const loadPerson = useCallback(async () => {
    if (!systemUser?.id_persona) {
      setPerson(null);
      setPersonError("");
      setPersonLoading(false);
      return;
    }
    if (!supabase) {
      setPersonError("No fue posible consultar los datos del perfil.");
      return;
    }
    setPersonLoading(true);
    setPersonError("");
    const { data, error } = await supabase
      .from("persona")
      .select("nombre, apellido1, apellido2")
      .eq("id_persona", systemUser.id_persona)
      .maybeSingle();
    if (error) {
      setPersonError("No fue posible cargar el nombre asociado al perfil.");
      setPerson(null);
    } else {
      setPerson(data);
    }
    setPersonLoading(false);
  }, [systemUser?.id_persona]);

  useEffect(() => {
    void loadPerson().catch(() => {
      setPersonError("No fue posible cargar el nombre asociado al perfil.");
      setPersonLoading(false);
    });
  }, [loadPerson, personRequest]);

  const updatePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");
    if (password.length < 8) {
      setPasswordError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      setPasswordError("La confirmación no coincide con la contraseña.");
      return;
    }
    if (!supabase) {
      setPasswordError("La conexión de autenticación no está configurada.");
      return;
    }

    setPasswordLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setPassword("");
      setConfirmPassword("");
      setPasswordSuccess("La contraseña se actualizó correctamente.");
    } catch {
      setPasswordError("No fue posible actualizar la contraseña. Inténtalo de nuevo.");
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleSignOut = async () => {
    setLogoutError("");
    try {
      await signOut();
      navigate("/admin/login", { replace: true });
    } catch {
      setLogoutError("No fue posible cerrar sesión. Intenta de nuevo.");
    }
  };

  const fullName = person
    ? [person.nombre, person.apellido1, person.apellido2].filter(Boolean).join(" ")
    : "No disponible";

  return (
    <div>
      <section className="page-heading"><div><p>Cuenta</p><h1>Perfil</h1></div></section>
      <section className="panel profile-panel" aria-label="Datos de la cuenta">
        <dl className="profile-details">
          <div><dt>Nombre</dt><dd>{personLoading ? "Cargando..." : fullName}</dd></div>
          <div><dt>Correo</dt><dd>{user?.email ?? "No disponible"}</dd></div>
          <div><dt>Rol</dt><dd>{role ? roleLabels[role] : "No disponible"}</dd></div>
          <div><dt>Estado de la cuenta</dt><dd>{systemUser?.activo ? "Activa" : "Inactiva"}</dd></div>
          <div><dt>Último acceso</dt><dd>{formatDate(systemUser?.ultimo_acceso ?? null)}</dd></div>
        </dl>
        {personError && (
          <div className="alert error" role="alert">
            {personError}
            <button className="inline-button" type="button" onClick={() => setPersonRequest((value) => value + 1)}>Reintentar</button>
          </div>
        )}
      </section>

      <section className="panel profile-password">
        <div className="section-heading"><h2>Cambiar contraseña</h2></div>
        <p className="muted">Usa una contraseña de al menos 8 caracteres.</p>
        {passwordError && <div className="alert error" role="alert">{passwordError}</div>}
        {passwordSuccess && <div className="alert success" role="status">{passwordSuccess}</div>}
        <form onSubmit={updatePassword} noValidate>
          <label htmlFor="new-password">Nueva contraseña</label>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          <label htmlFor="confirm-password">Confirmar contraseña</label>
          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
          />
          <button className="primary-button" type="submit" disabled={passwordLoading}>
            {passwordLoading ? "Actualizando..." : "Actualizar contraseña"}
          </button>
        </form>
      </section>
      {logoutError && <div className="alert error" role="alert">{logoutError}</div>}
      <button className="secondary-button signout-secondary" type="button" onClick={() => void handleSignOut()}>Cerrar sesión</button>
    </div>
  );
}
