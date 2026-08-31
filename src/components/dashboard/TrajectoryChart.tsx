"use client";

import { useState } from "react";
import styles from "./TrajectoryChart.module.css";

interface HoverItem {
  name: string;
  text: string;
  score: string;
}

interface TrajectoryChartProps {
  custPoints: string;
  agentPoints: string;
  rollPoints: string;
  ribbonColors: string[];
  hoverItems: HoverItem[];
  pA: string;
  pB: string;
  midLabel: string;
  lastLabel: string;
  focus: number;
  onSelect: (index: number) => void;
}

export function TrajectoryChart({
  custPoints,
  agentPoints,
  rollPoints,
  ribbonColors,
  hoverItems,
  pA,
  pB,
  midLabel,
  lastLabel,
  focus,
  onSelect,
}: TrajectoryChartProps) {
  const [hover, setHover] = useState(-1);
  const n = ribbonColors.length;
  const hoverOn = hover >= 0;
  const hoverX = hoverOn ? (((hover + 0.5) / n) * 1000).toFixed(1) : "0";
  const tipLeft = hoverOn ? ((hover + 0.5) / n) * 100 : 0;
  const item = hoverOn ? hoverItems[hover] : null;

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <div className={styles.title}>Sentiment trajectory</div>
        <div className={styles.legend}>
          <div className={styles.legendItem}>
            <span className={`${styles.swatch} ${styles.swatchA}`} />
            {pA}
          </div>
          <div className={styles.legendItem}>
            <span className={`${styles.swatch} ${styles.swatchB}`} />
            {pB}
          </div>
          <div className={styles.legendItem}>
            <span className={`${styles.swatch} ${styles.swatchRoll}`} />
            Rolling mean
          </div>
        </div>
      </div>

      <div className={styles.chartArea}>
        <div className={styles.axis}>
          <div>+1</div>
          <div>0</div>
          <div>−1</div>
        </div>
        <svg viewBox="0 0 1000 200" preserveAspectRatio="none" className={styles.svg}>
          <rect x="0" y="0" width="1000" height="100" fill="#f6faf8" />
          <rect x="0" y="100" width="1000" height="100" fill="#fdf7f5" />
          <line x1="0" y1="50" x2="1000" y2="50" stroke="#e7edf4" strokeWidth="1" />
          <line x1="0" y1="150" x2="1000" y2="150" stroke="#e7edf4" strokeWidth="1" />
          <line x1="0" y1="100" x2="1000" y2="100" stroke="#9aa8bc" strokeWidth="1" strokeDasharray="5 4" />
          <polyline
            points={rollPoints}
            fill="none"
            stroke="#6b84a8"
            strokeWidth="5"
            strokeLinejoin="round"
            strokeLinecap="round"
            opacity="0.55"
            vectorEffect="non-scaling-stroke"
          />
          <polyline
            points={custPoints}
            fill="none"
            stroke="var(--sl-navy-800)"
            strokeWidth="2"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          <polyline
            points={agentPoints}
            fill="none"
            stroke="var(--sl-orange-link)"
            strokeWidth="2"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          {hoverOn && (
            <line x1={hoverX} y1="0" x2={hoverX} y2="200" stroke="var(--sl-text-900)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          )}
        </svg>

        <div className={styles.ribbonWrap}>
          <div className={styles.ribbon}>
            {ribbonColors.map((color, i) => (
              <div
                key={i}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(-1)}
                onClick={() => onSelect(i)}
                className={styles.cell}
                style={{
                  background: color,
                  outline: focus === i ? "2px solid var(--sl-text-900)" : "none",
                  transform: hover === i ? "scaleY(1.28)" : "none",
                }}
              />
            ))}
          </div>
          <div className={styles.labels}>
            <div>sentence 1</div>
            <div>{midLabel}</div>
            <div>{lastLabel}</div>
          </div>

          {hoverOn && item && (
            <div className={styles.tooltip} style={{ left: `${tipLeft}%` }}>
              <div className={styles.tooltipMeta}>
                {item.name} · sentence {hover + 1} · {item.score}
              </div>
              <div className={styles.tooltipText}>{item.text}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
