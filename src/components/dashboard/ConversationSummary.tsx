import styles from "./ConversationSummary.module.css";

interface ConversationSummaryProps {
  summary: string;
  tags: Array<[string, string]>;
}

export function ConversationSummary({ summary, tags }: ConversationSummaryProps) {
  return (
    <div className={styles.panel}>
      <div className={styles.title}>Conversation summary</div>
      <div className={styles.text}>{summary}</div>
      <div className={styles.tags}>
        {tags.map(([k, v]) => (
          <div key={`${k}-${v}`} className={styles.tag}>
            {k}: {v}
          </div>
        ))}
      </div>
    </div>
  );
}
