import type { KpiCard } from "@/lib/types";
import styles from "./KpiStrip.module.css";

interface KpiStripProps {
  kpis: KpiCard[];
}

export function KpiStrip({ kpis }: KpiStripProps) {
  return (
    <div className={styles.strip}>
      {kpis.map((k) => (
        <div key={k.key} title={k.tip} className={`${styles.card} ${k.ok ? "" : styles.cardMuted}`}>
          <div className={`${styles.label} ${k.ok ? "" : styles.labelMuted}`}>{k.label}</div>
          <div className={styles.valueRow}>
            <div className={styles.value} style={{ color: k.ok ? k.valueColor : "var(--sl-grey-mute)" }}>
              {k.value}
            </div>
            {k.ok && k.delta && (
              <div className={styles.delta} style={{ color: k.deltaColor }}>
                {k.delta}
              </div>
            )}
          </div>
          <div className={styles.foot}>{k.foot}</div>
        </div>
      ))}
    </div>
  );
}
