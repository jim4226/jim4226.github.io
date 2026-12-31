import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import profiles from "./data/ecgProfiles.json";
import styles from "./HeartExplorer.module.css";

const sequence = [
  { id: "anatomy", label: "Base", title: "All surfaces", color: "#006b56",
    description: "Each clock estimates age from one part of the ECG. Select a phase to see the window it uses." },
  { id: "P", label: "P", title: "Atrial activation", color: "#b04331",
    description: "The P window covers atrial activation. Coral marks the left and right atrial surfaces." },
  { id: "AV", label: "AV", title: "AV conduction", color: "#875400",
    description: "The AV clock uses the PR segment. This MRI has no AV-node surface, so the heart stays neutral." },
  { id: "QRS", label: "QRS", title: "Ventricular activation", color: "#375ac2",
    description: "The QRS window covers ventricular activation. Blue marks the two ventricular surfaces." },
  { id: "STT", label: "ST–T", title: "Ventricular recovery", color: "#a22962",
    description: "The ST–T window covers recovery. Pink marks both ventricular surfaces and the epicardium." },
] as const;

export type HeartPhase = typeof sequence[number]["id"];
type Profile = typeof profiles[number];

function plotBeat({ medianBeat }: Profile) {
  const first = medianBeat[0][0];
  const last = medianBeat[medianBeat.length - 1][0];
  const values = medianBeat.map(([, value]) => value);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const x = (time: number) => (time - first) * 600 / (last - first);
  const y = (value: number) => 12 + (high - value) * 116 / (high - low);
  const path = medianBeat.map(([time, value], i) =>
    `${i === 0 ? "M" : "L"}${x(time).toFixed(2)} ${y(value).toFixed(2)}`
  ).join(" ");
  return { path, x, first, last };
}

// Frozen samples and model windows are seconds relative to the aligned beat.
// AV is the PR segment in the released record, as on the participant page.
const plots = profiles.map(plotBeat);
const ms = (seconds: number) => Math.round(seconds * 1000);

export default function HeartPhaseGuide({ phase, onPhase, participant }: {
  phase: HeartPhase;
  onPhase: (phase: HeartPhase) => void;
  participant: string;
}) {
  const profileIndex = Math.max(0, profiles.findIndex((item) => item.id === participant));
  const profile = profiles[profileIndex];
  const { path, x, first, last } = plots[profileIndex];
  const current = sequence.find((step) => step.id === phase) ?? sequence[0];
  const range = phase === "anatomy" ? null : profile.windows[phase === "AV" ? "PR" : phase];
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const next = sequence[sequence.indexOf(current) + 1];
    const timer = window.setTimeout(() => {
      if (next) onPhase(next.id);
      else setPlaying(false);
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [current, playing, onPhase]);

  return (
    <section className={styles.guide} aria-labelledby="phase-guide"
      style={{ "--phase": current.color } as CSSProperties}>
      <div className={styles.guideHeading}>
        <div>
          <span className={styles.kicker}>PTB-XL · Median of {profile.beats} beats</span>
          <h2 id="phase-guide">One beat, four clocks</h2>
        </div>
        <button className={styles.play} type="button" onClick={() => {
          if (!playing) onPhase("P");
          setPlaying(!playing);
        }}>
          <svg aria-hidden="true" viewBox="0 0 16 16">
            <path d={playing ? "M3 3h10v10H3Z" : "M4 2 14 8 4 14Z"} fill="currentColor" />
          </svg>
          {playing ? "Stop" : "Play phases"}
        </button>
      </div>

      <figure className={styles.trace}>
        <svg viewBox="0 0 600 140" preserveAspectRatio="none" role="img" aria-label={`PTB-XL median beat. ${range ? current.label + " model window highlighted" : "Full trace"}.`}>
          {range && <rect x={x(range[0])} width={x(range[1]) - x(range[0])} height="140" fill="currentColor" fillOpacity=".14" />}
          {range?.map((time) => <line key={time} x1={x(time)} x2={x(time)} y2="140" stroke="currentColor" strokeDasharray="3 3" />)}
          <path d={path} fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" vectorEffect="non-scaling-stroke" />
        </svg>
        <figcaption><span>{ms(first)} ms</span>
          <span>{range ? `${current.label} window · ${ms(range[0])} to ${ms(range[1])} ms` : "Aligned time"}</span>
          <span>+{ms(last)} ms</span></figcaption>
      </figure>

      <div className={`heart-phase-tabs ${styles.phases}`} role="group" aria-label="Explanatory ECG localization">
        {sequence.map((step) => (
          <button key={step.id} type="button" data-phase={step.id} aria-label={`${step.label} · ${step.title}`}
            aria-pressed={phase === step.id} onClick={() => { setPlaying(false); onPhase(step.id); }}>
            {step.label}
          </button>
        ))}
      </div>
      <p aria-live="polite" className={styles.caption}>{current.description}</p>
      <p>Colors illustrate anatomy. The model does not measure electrical activity on these surfaces.</p>
      <Link href={`/participant/?participant=${profile.id}${phase === "anatomy" ? "" : `&phase=${phase}`}`}>
        Explore the ECG and its age estimates →
      </Link>
    </section>
  );
}
