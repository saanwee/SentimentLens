"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteAnalysis } from "@/lib/actions/analyses";
import { formatDisplayLabel } from "@/lib/sentimentUtils";
import type { ConversationFormat } from "@/types/analysis";
import styles from "./AnalysisSidebar.module.css";

export interface SidebarAnalysis {
  id: string;
  title: string;
  format: ConversationFormat;
  createdAt: string;
}

interface AnalysisSidebarProps {
  analyses: SidebarAnalysis[];
}

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(
    new Date(iso)
  );
}

export function AnalysisSidebar({ analyses }: AnalysisSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const handleDelete = (id: string, href: string) => {
    if (!window.confirm("Delete this analysis? This can't be undone.")) return;
    setPendingId(id);
    startTransition(async () => {
      await deleteAnalysis(id);
      setPendingId(null);
      if (pathname === href) router.push("/upload");
    });
  };

  return (
    <nav className={styles.sidebar} aria-label="Past analyses">
      <Link href="/upload" className={styles.newButton}>
        + New analysis
      </Link>

      <div className={styles.sectionLabel}>Your analyses</div>

      {analyses.length === 0 ? (
        <div className={styles.empty}>Nothing analysed yet.</div>
      ) : (
        <ul className={styles.list}>
          {analyses.map((a) => {
            const href = `/dashboard/${a.id}`;
            const active = pathname === href;
            return (
              <li key={a.id} className={styles.itemRow}>
                <Link href={href} className={`${styles.item} ${active ? styles.itemActive : ""}`}>
                  <div className={styles.itemTitle}>{a.title}</div>
                  <div className={styles.itemMeta}>
                    {formatDisplayLabel(a.format)} · {formatDate(a.createdAt)}
                  </div>
                </Link>
                <button
                  type="button"
                  className={styles.deleteButton}
                  aria-label={`Delete ${a.title}`}
                  disabled={pendingId === a.id}
                  onClick={() => handleDelete(a.id, href)}
                >
                  ×
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </nav>
  );
}
