"use client";

import type { RefObject } from "react";
import type { TranscriptFilter, TranscriptRow } from "@/lib/types";
import styles from "./TranscriptPane.module.css";

const FILTERS: TranscriptFilter[] = ["All", "Customer", "Agent"];

interface TranscriptPaneProps {
  rows: TranscriptRow[];
  filter: TranscriptFilter;
  onFilterChange: (filter: TranscriptFilter) => void;
  translated: boolean;
  onToggleTranslate: () => void;
  supportsTranslation: boolean;
  focus: number;
  paneRef: RefObject<HTMLDivElement | null>;
}

export function TranscriptPane({
  rows,
  filter,
  onFilterChange,
  translated,
  onToggleTranslate,
  supportsTranslation,
  focus,
  paneRef,
}: TranscriptPaneProps) {
  return (
    <div className={styles.panel}>
      <div className={styles.toolbar}>
        <div className={styles.title}>Transcript</div>
        <div className={styles.filterGroup}>
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => onFilterChange(f)}
              className={`${styles.filterButton} ${filter === f ? styles.filterActive : ""}`}
            >
              {f}
            </button>
          ))}
        </div>
        {supportsTranslation && (
          <div className={styles.translateGroup}>
            <span className={styles.translateLabel}>Original</span>
            <button
              type="button"
              onClick={onToggleTranslate}
              className={styles.switchTrack}
              style={{ justifyContent: translated ? "flex-end" : "flex-start" }}
              aria-pressed={translated}
              aria-label="Toggle translation"
            >
              <span className={styles.switchKnob} />
            </button>
            <span className={styles.translateLabel}>Translated</span>
          </div>
        )}
      </div>

      <div ref={paneRef} className={styles.scrollArea}>
        {rows.map((r, i) => (
          <div
            key={r.idx}
            data-idx={r.idx}
            title={r.reason}
            className={styles.row}
            style={{
              borderTop: i === 0 ? "none" : undefined,
              borderLeftColor: r.scoreColor,
              borderLeftStyle: r.unsure ? "dotted" : "solid",
              background: focus === r.idx ? "var(--sl-bg-tint-amber)" : undefined,
              boxShadow: focus === r.idx ? "inset 0 0 0 1px var(--sl-border-amber-strong)" : undefined,
            }}
          >
            <div className={styles.identity}>
              <div className={styles.name} style={{ color: r.nameColor }}>
                {r.name}
              </div>
              <div className={styles.time}>{r.time}</div>
            </div>
            <div className={styles.body}>
              <div className={styles.text}>{r.text}</div>
              {r.gloss && <div className={styles.gloss}>{r.gloss}</div>}
              {r.chips.length > 0 && (
                <div className={styles.chips}>
                  {r.chips.map((c) => (
                    <div key={c} className={styles.chip}>
                      {c}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className={styles.score} style={{ color: r.scoreColor }}>
              {r.score}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
