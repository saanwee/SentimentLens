"use client";

import { useMemo, useRef, useState } from "react";
import { computeDashboardAnalysis, formatAnalysedAt, formatDisplayLabel } from "@/lib/sentimentUtils";
import type { AnalysisRecord } from "@/lib/db/analyses";
import type { Role, RoleMap, TranscriptFilter } from "@/lib/types";
import { DetectionStrip } from "./DetectionStrip";
import { RoleEditor } from "./RoleEditor";
import { VerdictCard } from "./VerdictCard";
import { KpiStrip } from "./KpiStrip";
import { DriversPanel } from "./DriversPanel";
import { TrajectoryChart } from "./TrajectoryChart";
import { ConversationSummary } from "./ConversationSummary";
import { TranscriptPane } from "./TranscriptPane";
import { DashboardFooter } from "./DashboardFooter";
import styles from "./DashboardScreen.module.css";

interface DashboardScreenProps {
  analysis: AnalysisRecord;
}

export function DashboardScreen({ analysis }: DashboardScreenProps) {
  const { response } = analysis;
  const [participantA, participantB] = response.participants;

  const [roles, setRoles] = useState<RoleMap>(() =>
    Object.fromEntries(response.participants.map((p) => [p.speaker_id, p.role as Role]))
  );
  const [rolesOpen, setRolesOpen] = useState(false);
  const [filter, setFilter] = useState<TranscriptFilter>("All");
  const [translated, setTranslated] = useState(false);
  const [focus, setFocus] = useState(-1);
  const paneRef = useRef<HTMLDivElement>(null);

  const dashboardAnalysis = useMemo(
    () => computeDashboardAnalysis(response, { roles, filter, translated }),
    [response, roles, filter, translated]
  );

  const scrollToSentence = (idx: number) => {
    setFocus(idx);
    setFilter("All");
    requestAnimationFrame(() => {
      const pane = paneRef.current;
      if (!pane) return;
      const el = pane.querySelector<HTMLElement>(`[data-idx="${idx}"]`);
      if (el) pane.scrollTop = Math.max(0, el.offsetTop - 16);
      const rect = pane.getBoundingClientRect();
      const y = rect.top + window.scrollY - 140;
      window.scrollTo({ top: y, behavior: "smooth" });
    });
  };

  const handleRoleChange = (speakerId: string, role: Role) => {
    setRoles((prev) => ({ ...prev, [speakerId]: role }));
    setFilter("All");
  };

  const exportJson = () => {
    const payload = {
      model: response.model,
      analysed_at: response.analysed_at,
      format: response.format,
      participants: response.participants.map((p) => ({ name: p.name, role: roles[p.speaker_id] ?? p.role })),
      language_mix: response.language_mix,
      verdict: {
        label: dashboardAnalysis.label,
        mixed: dashboardAnalysis.mixed,
        score: Number(response.overall_sentiment.score.toFixed(3)),
        confidence: response.overall_sentiment.confidence,
      },
      sentences: response.sentences,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sentimentlens-${analysis.id}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const rolesLine = response.participants.map((p) => `${p.name} (${roles[p.speaker_id] ?? p.role})`).join(" · ");
  const languageLine = response.language_mix
    ? response.language_mix.map((l) => `${Math.round(l.share * 100)}% ${l.language}`).join(" · ")
    : "100% English";

  return (
    <div className={styles.content}>
      <DetectionStrip
        formatLabel={formatDisplayLabel(response.format)}
        rolesLine={rolesLine}
        languageLine={languageLine}
        sentenceCount={dashboardAnalysis.count}
        onToggleRoles={() => setRolesOpen((v) => !v)}
      />

      {rolesOpen && (
        <RoleEditor participants={response.participants} roles={roles} onChange={handleRoleChange} onClose={() => setRolesOpen(false)} />
      )}

      <VerdictCard
        label={dashboardAnalysis.label}
        color={dashboardAnalysis.color}
        mixed={dashboardAnalysis.mixed}
        scoreText={dashboardAnalysis.scoreText}
        verdictNote={dashboardAnalysis.verdictNote}
        posPct={dashboardAnalysis.posPct}
        neuPct={dashboardAnalysis.neuPct}
        negPct={dashboardAnalysis.negPct}
        confidencePct={dashboardAnalysis.confidencePct}
      />

      <KpiStrip kpis={dashboardAnalysis.kpis} />

      <DriversPanel drivers={dashboardAnalysis.drivers} focus={focus} onSelect={scrollToSentence} />

      <TrajectoryChart
        custPoints={dashboardAnalysis.custPoints}
        agentPoints={dashboardAnalysis.agentPoints}
        rollPoints={dashboardAnalysis.rollPoints}
        ribbonColors={dashboardAnalysis.ribbonColors}
        hoverItems={dashboardAnalysis.hoverItems}
        pA={participantA ? `${participantA.name} (${roles[participantA.speaker_id] ?? participantA.role})` : ""}
        pB={participantB ? `${participantB.name} (${roles[participantB.speaker_id] ?? participantB.role})` : ""}
        midLabel={dashboardAnalysis.midLabel}
        lastLabel={dashboardAnalysis.lastLabel}
        focus={focus}
        onSelect={scrollToSentence}
      />

      <ConversationSummary
        summary={response.summary}
        tags={response.tags.map((t) => [t.category, t.value] as [string, string])}
      />

      <TranscriptPane
        rows={dashboardAnalysis.rows}
        filter={filter}
        onFilterChange={setFilter}
        translated={translated}
        onToggleTranslate={() => setTranslated((v) => !v)}
        supportsTranslation={response.sentences.some((s) => s.translated_text)}
        focus={focus}
        paneRef={paneRef}
      />

      <DashboardFooter onExport={exportJson} analysedAtLabel={formatAnalysedAt(response.analysed_at)} model={response.model} />
    </div>
  );
}
