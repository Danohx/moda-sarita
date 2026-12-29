import { useCallback, useState, type FormEvent } from "react";
import { Clock3, Facebook, LoaderCircle, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { crearMensajeContactoPublico } from "@shared/api/contacto.api";
import { toApiError } from "@shared/api/errors";
import { useTiendaInfo } from "@web/config/useTiendaInfo";
import { Turnstile } from "../components/Turnstile";
import styles from "./ContactPage.module.css";

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;

export function ContactPage() {
  const tienda = useTiendaInfo();
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  const [form, setForm] = useState({ nombre: "", email: "", telefono: "", asunto: "", mensaje: "", website: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const captchaFallo = useCallback(
    () => setError("No se pudo cargar la verificación. Recarga la página o llámanos por teléfono."),
    [],
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError(""); setMessage("");
    try {
      const response = await crearMensajeContactoPublico({ ...form, telefono: form.telefono || null, captchaToken: captcha });
      setMessage(response.msg || "Recibimos tu mensaje. Te responderemos a la brevedad.");
      setForm({ nombre: "", email: "", telefono: "", asunto: "", mensaje: "", website: "" });
    } catch (cause) { setError(toApiError(cause, "No se pudo enviar el mensaje.").message); }
    finally { setLoading(false); setCaptcha(null); setIntento((n) => n + 1); }
  }

  return <main className={`${styles.page} container`}><header className={styles.header}><p>Contacto</p><h1>Estamos para ayudarte</h1><span>Escríbenos sobre productos, pedidos, pagos o entregas. También puedes visitarnos directamente en Huejutla.</span></header><div className={styles.layout}><aside className={styles.info}><div className={styles.infoItem}><span><MapPin size={20} /></span><div><strong>Visítanos</strong><a href={tienda.mapaHref} target="_blank" rel="noreferrer">{tienda.direccion}</a></div></div><div className={styles.infoItem}><span><Phone size={20} /></span><div><strong>Teléfono</strong><a href={tienda.telefonoHref}>{tienda.telefono}</a></div></div>{tienda.whatsappHref && <div className={styles.infoItem}><span><MessageCircle size={20} /></span><div><strong>WhatsApp</strong><a href={tienda.whatsappHref} target="_blank" rel="noreferrer">Escríbenos</a></div></div>}{tienda.email && <div className={styles.infoItem}><span><Mail size={20} /></span><div><strong>Correo</strong><a href={`mailto:${tienda.email}`}>{tienda.email}</a></div></div>}<div className={styles.infoItem}><span><Facebook size={20} /></span><div><strong>Facebook</strong><a href={tienda.facebookUrl} target="_blank" rel="noreferrer">Moda Sarita Boutique</a></div></div><div className={styles.infoItem}><span><Clock3 size={20} /></span><div><strong>Horario de atención</strong><p>{tienda.horario ?? "Te responderemos dentro del horario de la boutique."}</p></div></div></aside><form className={styles.form} onSubmit={handleSubmit}><div className={styles.grid}><div className={styles.field}><label htmlFor="contact-name">Nombre</label><input id="contact-name" value={form.nombre} onChange={(event) => setForm({ ...form, nombre: event.target.value })} minLength={2} required /></div><div className={styles.field}><label htmlFor="contact-email">Correo</label><input id="contact-email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /></div><div className={styles.field}><label htmlFor="contact-phone">Teléfono</label><input id="contact-phone" value={form.telefono} onChange={(event) => setForm({ ...form, telefono: event.target.value })} /></div><div className={styles.field}><label htmlFor="contact-subject">Asunto</label><input id="contact-subject" value={form.asunto} onChange={(event) => setForm({ ...form, asunto: event.target.value })} minLength={3} required /></div><div className={`${styles.field} ${styles.full}`}><label htmlFor="contact-message">Mensaje</label><textarea id="contact-message" value={form.mensaje} onChange={(event) => setForm({ ...form, mensaje: event.target.value })} minLength={10} maxLength={5000} required /></div><div className={styles.honeypot}><label htmlFor="contact-website">Sitio web</label><input id="contact-website" value={form.website} onChange={(event) => setForm({ ...form, website: event.target.value })} tabIndex={-1} autoComplete="off" /></div></div>{SITE_KEY && <Turnstile key={intento} siteKey={SITE_KEY} onToken={setCaptcha} onFallo={captchaFallo} />}{error && <div role="alert" className={`${styles.feedback} ${styles.error}`}>{error}</div>}{message && <div role="status" className={`${styles.feedback} ${styles.success}`}>{message}</div>}<button className={styles.submit} type="submit" disabled={loading || Boolean(SITE_KEY && !captcha)}>{loading && <LoaderCircle size={18} className="spin" />}{loading ? "Enviando..." : "Enviar mensaje"}</button></form></div></main>;
}
