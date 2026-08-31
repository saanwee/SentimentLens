import type { ReactNode } from "react";
import { AppHeader } from "./AppHeader";
import { AnalysisSidebar, type SidebarAnalysis } from "./AnalysisSidebar";
import styles from "./AppShell.module.css";

interface AppShellProps {
  email: string;
  analyses: SidebarAnalysis[];
  children: ReactNode;
}

export function AppShell({ email, analyses, children }: AppShellProps) {
  return (
    <div className={styles.shell}>
      <AppHeader email={email} sticky brandLinkable />
      <div className={styles.body}>
        <AnalysisSidebar analyses={analyses} />
        <main className={styles.main}>{children}</main>
      </div>
    </div>
  );
}
