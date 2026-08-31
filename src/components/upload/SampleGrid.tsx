"use client";

import { SAMPLES } from "@/lib/sentimentData";
import styles from "./SampleGrid.module.css";

interface SampleGridProps {
  selectedFile: string | null;
  onSelect: (sampleIndex: number) => void;
}

export function SampleGrid({ selectedFile, onSelect }: SampleGridProps) {
  return (
    <div className={styles.grid}>
      {SAMPLES.map((sample, i) => (
        <button
          key={sample.fileName}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(i);
          }}
          className={`${styles.card} ${selectedFile === sample.fileName ? styles.selected : ""}`}
        >
          <span className={styles.cardTitle}>{sample.title}</span>
          <span className={styles.cardNote}>{sample.note}</span>
        </button>
      ))}
    </div>
  );
}
