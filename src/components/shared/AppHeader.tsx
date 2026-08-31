import Link from "next/link";
import { logout } from "@/lib/actions/auth";
import styles from "./AppHeader.module.css";

interface AppHeaderProps {
  email: string;
  /** Sticky beneath the viewport top, used on the dashboard's longer scroll. */
  sticky?: boolean;
  /** Whether the product name links back to the upload screen. */
  brandLinkable?: boolean;
}

export function AppHeader({ email, sticky = false, brandLinkable = false }: AppHeaderProps) {
  return (
    <header className={`${styles.header} ${sticky ? styles.sticky : ""}`}>
      <div className={styles.brand}>
        {brandLinkable ? (
          <Link href="/upload" className={styles.name}>
            SentimentLens
          </Link>
        ) : (
          <span className={styles.name}>SentimentLens</span>
        )}
      </div>
      <div className={styles.right}>
        <span className={styles.email}>{email}</span>
        <form action={logout}>
          <button type="submit" className={styles.logout}>
            Log out
          </button>
        </form>
      </div>
    </header>
  );
}
