"use client";

import { useEffect, useState } from "react";
import { startAnalysis } from "@/lib/actions/analyses";
import { SAMPLES, UPLOAD_STAGE_NAMES } from "@/lib/sentimentData";
import type { StagedFile, UploadMode } from "@/lib/types";
import { Dropzone } from "./Dropzone";
import { SampleGrid } from "./SampleGrid";
import { LoadingPanel } from "./LoadingPanel";
import { ErrorPanel } from "./ErrorPanel";
import styles from "./UploadScreen.module.css";

const STAGE_INTERVAL_MS = 900;
const HINGLISH_SAMPLE_INDEX = 2;

export function UploadScreen() {
  const [mode, setMode] = useState<UploadMode>("form");
  const [staged, setStaged] = useState<StagedFile | null>(null);
  const [stage, setStage] = useState(-1);

  // Drives the loading animation. Advances one stage at a time until the
  // last one, then holds there (shown as "running", not "done") for as long
  // as the real analysis takes — it can be several real seconds against a
  // live AI backend, unlike the near-instant fixture, so the UI must not
  // claim completion before the Server Action actually redirects.
  useEffect(() => {
    if (mode !== "loading" || !staged || staged.bad) return;

    const lastStage = UPLOAD_STAGE_NAMES.length - 1;
    if (stage >= lastStage) {
      if (stage === lastStage) {
        startAnalysis({ title: staged.name, text: staged.text }).catch(() => setMode("error"));
      }
      return;
    }

    const timeout = setTimeout(() => setStage((s) => s + 1), STAGE_INTERVAL_MS);
    return () => clearTimeout(timeout);
  }, [mode, stage, staged]);

  const stageSample = (index: number) => {
    const sample = SAMPLES[index];
    setStaged({ name: sample.fileName, meta: sample.meta, bad: false, text: sample.text });
  };

  const analyze = () => {
    if (!staged) return;
    if (staged.bad) {
      setMode("error");
      return;
    }
    setMode("loading");
    setStage(0);
  };

  const retry = () => {
    setMode("form");
    setStaged(null);
    setStage(-1);
  };

  const loadGoodSample = () => {
    setMode("form");
    stageSample(HINGLISH_SAMPLE_INDEX);
  };

  const ready = !!staged && !staged.bad;

  return (
    <div className={styles.content}>
      <div className={styles.column}>
        {mode === "form" && (
          <div>
            <div className={styles.heading}>Analyse a conversation</div>
            <div className={styles.subheading}>
              Supports WhatsApp exports and call transcripts. Plain .txt, up to 5&nbsp;MB.
            </div>

            <Dropzone staged={staged} onStage={setStaged} onClear={() => setStaged(null)} />

            <div className={styles.sampleSectionLabel}>Or start from a sample</div>
            <div className={styles.sampleGrid}>
              <SampleGrid selectedFile={staged?.name ?? null} onSelect={stageSample} />
            </div>

            <div className={styles.ctaRow}>
              <button type="button" className={styles.ctaButton} disabled={!staged} onClick={analyze}>
                Analyse conversation
              </button>
              <div className={styles.ctaHint}>
                {ready
                  ? "Runs locally in the browser demo."
                  : staged?.bad
                    ? "That file can't be analysed."
                    : "Stage a file to continue."}
              </div>
            </div>
          </div>
        )}

        {mode === "loading" && staged && <LoadingPanel fileName={staged.name} stage={stage} />}

        {mode === "error" && <ErrorPanel onRetry={retry} onLoadSample={loadGoodSample} />}
      </div>
    </div>
  );
}
