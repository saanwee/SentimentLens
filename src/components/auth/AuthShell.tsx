import type { ReactNode } from "react";
import styles from "./AuthShell.module.css";

interface AuthShellProps {
  heading: string;
  subheading: string;
  footer: ReactNode;
  children: ReactNode;
}

export function AuthShell({ heading, subheading, footer, children }: AuthShellProps) {
  return (
    <div className={styles.shell}>
      <div className={styles.brandPanel}>
        <div className={styles.blobLarge} />
        <div className={styles.blobOrange} />

        <div className={styles.pitch}>
          <div className={styles.title}>
            Sentiment
            <br />
            Lens
          </div>
          <div className={styles.rule} />
          <div className={styles.tagline}>
            Turn any support conversation into a scored, auditable read on how the customer actually felt.
          </div>
        </div>

        <div className={styles.formatRow}>
          <div>WhatsApp exports</div>
          <div>Call transcripts</div>
          <div>Hinglish aware</div>
        </div>
      </div>

      <div className={styles.formPanel}>
        <div className={styles.formInner}>
          <div className={styles.heading}>{heading}</div>
          <div className={styles.subheading}>{subheading}</div>

          {children}

          <div className={styles.footerNote}>{footer}</div>
        </div>
      </div>
    </div>
  );
}
