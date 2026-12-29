import type { ElementType } from "react";
import { useNavigate } from "react-router-dom";
import styles from "../../../../styles/Dashboard.module.css";

type Props = {
  icon: ElementType;
  tono?: "alerta" | "aviso";
  title: string;
  description?: string;
  meta?: string;
  accion?: { label: string; to: string };
};

export default function FilaDashboard({
  icon: Icon,
  tono,
  title,
  description,
  meta,
  accion,
}: Props) {
  const navigate = useNavigate();
  const claseTono =
    tono === "alerta"
      ? styles.alertIcon
      : tono === "aviso"
        ? styles.warningIcon
        : "";

  return (
    <div className={styles.activityItem}>
      <div className={`${styles.activityIcon} ${claseTono}`}>
        <Icon size={16} />
      </div>

      <div className={styles.activityContent}>
        <p className={styles.activityTitle}>{title}</p>
        {description ? (
          <span className={styles.activityDesc}>{description}</span>
        ) : null}
        {meta ? <span className={styles.activityTime}>{meta}</span> : null}
        {accion ? (
          <button
            type="button"
            className={styles.inlineActionButton}
            onClick={() => navigate(accion.to)}
          >
            {accion.label}
          </button>
        ) : null}
      </div>
    </div>
  );
}
