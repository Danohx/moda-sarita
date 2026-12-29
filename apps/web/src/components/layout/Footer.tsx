import { Clock3, Facebook, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import { BrandLogo } from "@web/components/brand/BrandLogo";
import { STORE_CONFIG } from "@web/config/store.config";
import { useTiendaInfo } from "@web/config/useTiendaInfo";
import { NewsletterForm } from "@web/features/newsletter/components/NewsletterForm";
import styles from "./Footer.module.css";

export function Footer() {
  const currentYear = new Date().getFullYear();
  const tienda = useTiendaInfo();

  return (
    <footer className={styles.footer}>
      <div className={styles.boletin}>
        <div className="container"><NewsletterForm /></div>
      </div>
      <div className={`${styles.grid} container`}>
        <div className={styles.brandColumn}>
          <BrandLogo compact />
          <p>{STORE_CONFIG.tagline}</p>
          <a
            className={styles.facebook}
            href={tienda.facebookUrl}
            target="_blank"
            rel="noreferrer"
          >
            <Facebook size={18} />
            Síguenos en Facebook
          </a>
        </div>

        <div>
          <h2>Compra</h2>
          <nav className={styles.links} aria-label="Enlaces de compra">
            <Link to="/catalogo">Catálogo</Link>
            <Link to="/#destacados">Productos destacados</Link>
            <Link to="/carrito">Carrito</Link>
            <Link to="/mi-cuenta/pedidos">Mis pedidos</Link>
          </nav>
        </div>

        <div>
          <h2>Ayuda</h2>
          <nav className={styles.links} aria-label="Enlaces de ayuda">
            <Link to="/contacto">Contacto</Link>
            <Link to="/preguntas-frecuentes">Preguntas frecuentes</Link>
            <Link to="/privacidad">Privacidad</Link>
            <Link to="/politica-de-cambios">Política de cambios</Link>
          </nav>
        </div>

        <div>
          <h2>Boutique</h2>
          <div className={styles.contactList}>
            <a href={tienda.telefonoHref}>
              <Phone size={18} />
              <span>{tienda.telefono}</span>
            </a>
            <a
              href={tienda.mapaHref}
              target="_blank"
              rel="noreferrer"
            >
              <MapPin size={18} />
              <span>{tienda.direccion}</span>
            </a>
            {tienda.whatsappHref && (
              <a href={tienda.whatsappHref} target="_blank" rel="noreferrer">
                <MessageCircle size={18} />
                <span>WhatsApp</span>
              </a>
            )}
            {tienda.email && (
              <a href={`mailto:${tienda.email}`}>
                <Mail size={18} />
                <span>{tienda.email}</span>
              </a>
            )}
            {tienda.horario && (
              <p>
                <Clock3 size={18} />
                <span>{tienda.horario}</span>
              </p>
            )}
          </div>
        </div>
      </div>

      <div className={styles.bottom}>
        <div className={`${styles.bottomInner} container`}>
          <p>© {currentYear} Moda Sarita. Todos los derechos reservados.</p>
          <p>{STORE_CONFIG.finalSaleMessage}</p>
        </div>
      </div>
    </footer>
  );
}
