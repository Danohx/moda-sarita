import { useEffect, useState, type FormEvent } from "react";
import { KeyRound, LoaderCircle, ShieldCheck } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useNavigate } from "react-router-dom";
import { cuentaApi } from "@shared/api/cuenta.api";
import { toApiError } from "@shared/api/errors";
import { securityApi } from "@shared/api/security.api";
import { useAuth } from "@shared/context/AuthContext";
import styles from "../pages/AccountPages.module.css";

function CambiarContrasena() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  async function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (nueva !== confirmar) {
      setError("Las contraseñas nuevas no coinciden.");
      return;
    }
    setGuardando(true);
    try {
      await cuentaApi.cambiarContrasena(actual, nueva);
    } catch (cause) {
      setError(toApiError(cause, "No se pudo cambiar la contraseña.").message);
      setGuardando(false);
      return;
    }
    // Al quedar sin sesión, la ruta protegida lleva al login junto con este mensaje.
    navigate(".", { replace: true, state: { mensaje: "Contraseña actualizada. Inicia sesión de nuevo." } });
    // La API ya cerró todas las sesiones; aquí solo se limpia la del navegador.
    await logout().catch(() => {});
  }

  return (
    <form className={`${styles.card} ${styles.form}`} onSubmit={guardar}>
      <h2>Cambiar contraseña</h2>
      {error && <div className={`${styles.feedback} ${styles.error}`} role="alert">{error}</div>}
      <div className={styles.formGrid}>
        <div className={`${styles.field} ${styles.fieldFull}`}>
          <label htmlFor="password-actual">Contraseña actual</label>
          <input id="password-actual" type="password" autoComplete="current-password" value={actual} onChange={(event) => setActual(event.target.value)} required />
        </div>
        <div className={styles.field}>
          <label htmlFor="password-nueva">Nueva contraseña</label>
          <input id="password-nueva" type="password" autoComplete="new-password" minLength={8} aria-describedby="password-reglas" value={nueva} onChange={(event) => setNueva(event.target.value)} required />
        </div>
        <div className={styles.field}>
          <label htmlFor="password-confirmar">Repite la nueva contraseña</label>
          <input id="password-confirmar" type="password" autoComplete="new-password" minLength={8} value={confirmar} onChange={(event) => setConfirmar(event.target.value)} required />
        </div>
      </div>
      <p id="password-reglas" className={styles.ayuda}>
        Usa 8 caracteres o más, con mayúscula, minúscula, número y un carácter especial. Al guardar se cerrará tu sesión en todos tus dispositivos.
      </p>
      <div className={styles.actions}>
        <button className={styles.primary} type="submit" disabled={guardando}>
          {guardando ? <LoaderCircle size={18} className="spin" /> : <KeyRound size={18} />}
          Cambiar contraseña
        </button>
      </div>
    </form>
  );
}

function VerificacionDosPasos() {
  const [activo, setActivo] = useState<boolean | null>(null);
  const [qr, setQr] = useState("");
  const [desactivando, setDesactivando] = useState(false);
  const [codigo, setCodigo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  useEffect(() => {
    let active = true;
    securityApi
      .getSecurityStatus()
      .then(({ data }) => { if (active) setActivo(data.tfa_enabled); })
      .catch((cause) => { if (active) setError(toApiError(cause, "No se pudo consultar la verificación en dos pasos.").message); });
    return () => { active = false; };
  }, []);

  function cerrar() {
    setQr("");
    setDesactivando(false);
    setCodigo("");
    setContrasena("");
    setError("");
  }

  async function ejecutar(accion: () => Promise<void>, fallo: string) {
    setGuardando(true);
    setError("");
    setMensaje("");
    try {
      await accion();
    } catch (cause) {
      setError(toApiError(cause, fallo).message);
    } finally {
      setGuardando(false);
    }
  }

  const configurar = () =>
    ejecutar(async () => setQr((await securityApi.setup2FA()).otpauth_url), "No se pudo iniciar la configuración.");

  function confirmar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void ejecutar(async () => {
      if (qr) await securityApi.enable2FA(codigo.trim());
      else await securityApi.disable2FA({ contrasena, token: codigo.trim() });
      setActivo(Boolean(qr));
      setMensaje(qr ? "Listo. Te pediremos un código cada vez que inicies sesión." : "Desactivaste la verificación en dos pasos.");
      cerrar();
    }, "No se pudo verificar el código.");
  }

  const secreto = qr ? new URL(qr).searchParams.get("secret") : null;

  return (
    <section className={`${styles.card} ${styles.form}`}>
      <div>
        <h2>Verificación en dos pasos</h2>
        <p className={styles.ayuda}>
          {activo
            ? "Activa. Al entrar te pedimos un código de tu aplicación."
            : "Protege tu cuenta con un código de una aplicación como Google Authenticator."}
        </p>
      </div>
      {error && <div className={`${styles.feedback} ${styles.error}`} role="alert">{error}</div>}
      {mensaje && <div className={`${styles.feedback} ${styles.success}`} role="status">{mensaje}</div>}

      {(qr || desactivando) && (
        <form className={styles.form} onSubmit={confirmar}>
          {qr && (
            <div className={styles.qr}>
              <QRCodeSVG value={qr} size={172} marginSize={2} title="Código QR de verificación" />
              <p>Escanea el código con tu aplicación.{secreto && <> Si no puedes, escribe esta clave: <strong>{secreto}</strong></>}</p>
            </div>
          )}
          <div className={styles.formGrid}>
            {desactivando && (
              <div className={styles.field}>
                <label htmlFor="tfa-password">Contraseña</label>
                <input id="tfa-password" type="password" autoComplete="current-password" value={contrasena} onChange={(event) => setContrasena(event.target.value)} required />
              </div>
            )}
            <div className={styles.field}>
              <label htmlFor="tfa-codigo">Código de 6 números</label>
              <input id="tfa-codigo" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={codigo} onChange={(event) => setCodigo(event.target.value)} required />
            </div>
          </div>
          <div className={styles.actions}>
            <button className={styles.secondary} type="button" onClick={cerrar}>Volver</button>
            <button className={styles.primary} type="submit" disabled={guardando}>{qr ? "Activar" : "Desactivar"}</button>
          </div>
        </form>
      )}

      {!qr && !desactivando && activo !== null && (
        <div className={styles.actions}>
          <button className={styles.secondary} type="button" disabled={guardando} onClick={() => (activo ? setDesactivando(true) : void configurar())}>
            <ShieldCheck size={18} />
            {activo ? "Desactivar" : "Activar"}
          </button>
        </div>
      )}
    </section>
  );
}

export function SeguridadCuenta() {
  return (
    <div className={styles.seguridad}>
      <CambiarContrasena />
      <VerificacionDosPasos />
    </div>
  );
}
