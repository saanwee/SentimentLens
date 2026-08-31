export type Role = "Customer" | "Agent" | "Supervisor" | "Bot";

/** Keyed by the AnalysisResponse's `speaker_id`, not a fixed two-party enum. */
export type RoleMap = Record<string, Role>;

export type TranscriptFilter = "All" | Role;

export interface SampleFile {
  title: string;
  note: string;
  fileName: string;
  meta: string;
  text: string;
}

export type UploadMode = "form" | "loading" | "error";

export type StagedFile =
  | { bad: true; name: string; meta: string }
  | { bad: false; name: string; meta: string; text: string };

export interface KpiCard {
  key: string;
  label: string;
  value: string;
  delta: string;
  deltaColor: string;
  foot: string;
  ok: boolean;
  valueColor: string;
  tip: string;
}

export interface DriverItem {
  index: number;
  text: string;
  score: string;
  scoreColor: string;
  who: string;
  reason: string;
}

export interface TranscriptRow {
  idx: number;
  name: string;
  nameColor: string;
  time: string;
  text: string;
  gloss: string;
  reason: string;
  score: string;
  scoreColor: string;
  unsure: boolean;
  chips: string[];
}
