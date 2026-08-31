import type { Role, RoleMap } from "@/lib/types";
import type { AnalysisParticipant } from "@/types/analysis";
import styles from "./RoleEditor.module.css";

const ROLE_OPTIONS: Role[] = ["Customer", "Agent", "Supervisor", "Bot"];

interface RoleEditorProps {
  participants: AnalysisParticipant[];
  roles: RoleMap;
  onChange: (speakerId: string, role: Role) => void;
  onClose: () => void;
}

export function RoleEditor({ participants, roles, onChange, onClose }: RoleEditorProps) {
  return (
    <div className={styles.panel}>
      {participants.map(({ speaker_id, name }) => (
        <label key={speaker_id} className={styles.field}>
          <span className={styles.label}>{name}</span>
          <select
            className={styles.select}
            value={roles[speaker_id]}
            onChange={(e) => onChange(speaker_id, e.target.value as Role)}
          >
            {ROLE_OPTIONS.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
        </label>
      ))}
      <button type="button" className={styles.apply} onClick={onClose}>
        Apply
      </button>
      <div className={styles.hint}>Roles change which line is which in the chart and the KPI baseline.</div>
    </div>
  );
}
