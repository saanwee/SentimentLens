"use client";

import { type DragEvent, useRef, useState } from "react";
import { normalizeConversation } from "@/lib/normalize";
import type { StagedFile } from "@/lib/types";
import styles from "./Dropzone.module.css";

const MAX_BYTES = 5 * 1024 * 1024;

async function evaluate(file: File): Promise<StagedFile> {
  if (file.size > MAX_BYTES) {
    return { name: file.name, meta: "Too large — 5 MB cap", bad: true };
  }
  if (!/\.txt$/i.test(file.name)) {
    return { name: file.name, meta: "Unsupported type — .txt only", bad: true };
  }

  const text = await file.text();
  // The same normalizer that actually parses the conversation server-side
  // (tested, src/lib/normalize.ts) — not a separate, looser heuristic that
  // can silently drift out of sync with it.
  const { format, turns } = normalizeConversation(text);
  if (format === "unknown" || turns.length === 0) {
    return { name: file.name, meta: "No speaker turns detected", bad: true };
  }

  return {
    name: file.name,
    meta: `${Math.max(1, Math.round(file.size / 1024))} KB · ready`,
    bad: false,
    text,
  };
}

interface DropzoneProps {
  staged: StagedFile | null;
  onStage: (file: StagedFile) => void;
  onClear: () => void;
}

export function Dropzone({ staged, onStage, onClear }: DropzoneProps) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const pick = () => inputRef.current?.click();

  const onInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    onStage(await evaluate(file));
  };

  const onDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    onStage(await evaluate(file));
  };

  const zoneClass = [
    styles.zone,
    dragging ? styles.dragging : "",
    staged?.bad ? styles.bad : staged ? styles.hasFile : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={zoneClass}
      onClick={pick}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
    >
      <input ref={inputRef} type="file" accept=".txt,text/plain" hidden onChange={onInputChange} />
      {!staged ? (
        <div className={styles.empty}>
          <div className={styles.uploadIcon}>↑</div>
          <div className={styles.emptyTitle}>Drag a transcript here, or click to browse</div>
          <div className={styles.emptyHint}>.txt only · 5 MB cap</div>
        </div>
      ) : (
        <div className={styles.staged}>
          <div className={styles.fileIcon}>TXT</div>
          <div className={styles.fileMeta}>
            <div className={styles.fileName}>{staged.name}</div>
            <div className={styles.fileSub}>{staged.meta}</div>
          </div>
          <button
            type="button"
            className={styles.removeButton}
            onClick={(e) => {
              e.stopPropagation();
              onClear();
            }}
          >
            remove
          </button>
        </div>
      )}
    </div>
  );
}
