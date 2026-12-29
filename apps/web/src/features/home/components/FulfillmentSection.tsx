import { ArrowRight, MapPin, Store, Truck } from "lucide-react";
import { Link } from "react-router-dom";
import { useTiendaInfo } from "@web/config/useTiendaInfo";
import styles from "./FulfillmentSection.module.css";

export function FulfillmentSection() {
  const { direccion } = useTiendaInfo();

  return (
    <section className="section" aria-labelledby="fulfillment-title">
      <div className={`${styles.card} container`}>
        <div className={styles.intro}>
          <p>Compra como te resulte más cómodo</p>
          <h2 id="fulfillment-title">Recoge en tienda o solicita entrega.</h2>
          <span>
            Verás el costo de envío antes de confirmar tu pedido.
          </span>
          <Link className="text-link" to="/catalogo">
            Empezar a comprar
            <ArrowRight size={18} />
          </Link>
        </div>

        <div className={styles.options}>
          <article>
            <span className={styles.icon} aria-hidden="true">
              <Store size={25} />
            </span>
            <div>
              <h3>Recoger en boutique</h3>
              <p>Sin costo de envío. Consulta el avance de tu pedido en tu cuenta.</p>
              <small>
                <MapPin size={15} />
                {direccion}
              </small>
            </div>
          </article>

          <article>
            <span className={styles.icon} aria-hidden="true">
              <Truck size={25} />
            </span>
            <div>
              <h3>Entrega a domicilio</h3>
              <p>Marca tu casa en el mapa para saber si llegamos y cuánto cuesta.</p>
              <small>El costo depende de tu zona.</small>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
