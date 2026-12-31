"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import AnatomyExplorer from "./AnatomyExplorer";
import BrainMRIExplorer from "./BrainMRIExplorer";
import HeartExplorer from "./HeartExplorer";
import styles from "./AtlasDashboard.module.css";

type AtlasSystem = "heart" | "brain" | "skeleton" | "whole-body";

const SYSTEMS: Array<{
  id: AtlasSystem;
  index: string;
  label: string;
  caption: string;
}> = [
  { id: "heart", index: "01", label: "Heart MRI", caption: "5 surfaces" },
  { id: "brain", index: "02", label: "Brain MRI", caption: "4 volumes" },
  { id: "skeleton", index: "03", label: "Skeleton CT", caption: "63 masks" },
  { id: "whole-body", index: "04", label: "Whole-body CT", caption: "115 masks" },
];

function parseSystem(value: string | null): AtlasSystem {
  switch (value?.toLowerCase()) {
    case "brain":
    case "brain-mri":
      return "brain";
    case "skeleton":
    case "skeleton-ct":
      return "skeleton";
    case "body":
    case "whole_body":
    case "wholebody":
    case "whole-body":
    case "whole-body-ct":
      return "whole-body";
    default:
      return "heart";
  }
}

function recordHref(pathname: string, participant: string) {
  if (!participant) return pathname;
  return `${pathname}?${new URLSearchParams({ participant }).toString()}`;
}

function ActiveExplorer({ system, guidedMotion, participant }: { system: AtlasSystem; guidedMotion: boolean; participant: string }) {
  if (system === "heart") return <HeartExplorer guidedMotion={guidedMotion} participant={participant} />;
  if (system === "brain") return <BrainMRIExplorer />;
  if (system === "whole-body") return <AnatomyExplorer initialMode="body" showModeToggle={false} guidedMotion={guidedMotion} />;
  return <AnatomyExplorer initialMode="skeleton" showModeToggle={false} guidedMotion={guidedMotion} />;
}

function PresentationPointer({ enabled }: { enabled: boolean }) {
  const pointerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const pointer = pointerRef.current;
    if (!pointer) return;
    let releaseTimer = 0;

    const positionPointer = (event: PointerEvent) => {
      pointer.dataset.visible = "true";
      pointer.style.setProperty("--pointer-x", `${event.clientX}px`);
      pointer.style.setProperty("--pointer-y", `${event.clientY}px`);
    };
    const pressPointer = (event: PointerEvent) => {
      positionPointer(event);
      window.clearTimeout(releaseTimer);
      pointer.dataset.clicking = "false";
      void pointer.offsetWidth;
      pointer.dataset.clicking = "true";
    };
    const releasePointer = () => {
      releaseTimer = window.setTimeout(() => {
        pointer.dataset.clicking = "false";
      }, 420);
    };

    window.addEventListener("pointermove", positionPointer, true);
    window.addEventListener("pointerdown", pressPointer, true);
    window.addEventListener("pointerup", releasePointer, true);
    return () => {
      window.clearTimeout(releaseTimer);
      window.removeEventListener("pointermove", positionPointer, true);
      window.removeEventListener("pointerdown", pressPointer, true);
      window.removeEventListener("pointerup", releasePointer, true);
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <div ref={pointerRef} className="presentation-pointer" data-visible="false" data-clicking="false" aria-hidden="true">
      <span className="presentation-pointer-ring" />
      <svg viewBox="0 0 28 34" focusable="false">
        <path d="M3 2.5 24.5 19l-9.2 1.5 5.1 9-5.6 3.1-5-9.1-6.8 6.3Z" />
      </svg>
      <span className="presentation-pointer-label">FOCUS</span>
    </div>
  );
}

export default function AtlasDashboard() {
  const [system, setSystem] = useState<AtlasSystem>("heart");
  const [participant, setParticipant] = useState("");
  const [guidedMotion, setGuidedMotion] = useState(false);

  useEffect(() => {
    const readLocation = () => {
      const parameters = new URLSearchParams(window.location.search);
      setSystem(parseSystem(parameters.get("system")));
      setParticipant(parameters.get("participant") ?? "");
      setGuidedMotion(parameters.get("present") === "1" || parameters.get("demo") === "1");
    };
    readLocation();
    window.addEventListener("popstate", readLocation);
    return () => window.removeEventListener("popstate", readLocation);
  }, []);

  const active = SYSTEMS.find((item) => item.id === system) ?? SYSTEMS[0];

  const chooseSystem = (nextSystem: AtlasSystem) => {
    if (nextSystem === system) return;
    setSystem(nextSystem);
    const url = new URL(window.location.href);
    url.searchParams.set("system", nextSystem);
    window.history.pushState({ ...window.history.state, system: nextSystem }, "", `${url.pathname}${url.search}${url.hash}`);
  };

  return (
    <main className={`atlas-dashboard ${styles.viewer}`} data-presentation-mode={guidedMotion}>
      <PresentationPointer enabled={guidedMotion} />
      <div className={styles.shell}>
        <header className={styles.masthead}>
          <Link className={styles.brand} href={recordHref("/", participant)} aria-label="HumanVector Atlas home">
            <span>HumanVector</span> Atlas
          </Link>
          <nav className={styles.pages} aria-label="Atlas pages">
            <Link href={`/?system=${system}${participant ? `&participant=${encodeURIComponent(participant)}` : ""}`} aria-current="page">Atlas viewer</Link>
            <Link href={recordHref("/participant", participant)}>Participant</Link>
            <Link href={recordHref("/results", participant)}>Results</Link>
          </nav>
          <nav className={styles.sources} aria-label="Research materials">
            <a href="/papers/from-clocks-to-coordinates-full-paper.pdf" target="_blank" rel="noreferrer">Full paper ↗</a>
            <a href="/papers/from-clocks-to-coordinates-judge-brief.pdf" target="_blank" rel="noreferrer">Judge brief ↗</a>
            <a href="https://github.com/jim4226/humanvector-ecg-age-clocks" target="_blank" rel="noreferrer">Research repo ↗</a>
          </nav>
          <span className={styles.status}>Research only</span>
        </header>

        <nav className={`atlas-system-tabs ${styles.systems}`} aria-label="Anatomical system">
          {SYSTEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.id === system}
              aria-controls="atlas-active-viewer"
              onClick={() => chooseSystem(item.id)}
            >
              <span aria-hidden="true">{item.index}</span> {item.label} <small>{item.caption}</small>
            </button>
          ))}
        </nav>

        <aside className={styles.context} aria-label="Cross-cohort record boundary">
          <span><strong>Independent cohorts.</strong> ECGs and scans come from different people.</span>
          <Link href="/results/?slide=null">The prespecified ECG mortality test was null <span aria-hidden="true">→</span></Link>
        </aside>

        <section id="atlas-active-viewer" className={styles.workspace} aria-label={`${active.label} viewer`}>
          <ActiveExplorer system={system} guidedMotion={guidedMotion} participant={participant} />
        </section>

        <footer className={styles.footer}>
          <span>HumanVector Atlas · Jaron Mohammed</span>
          <nav aria-label="Dataset sources">
            <a href="https://physionet.org/content/ptb-xl/1.0.3/" target="_blank" rel="noreferrer">PTB-XL · CC BY 4.0</a>
            <a href="https://fcon_1000.projects.nitrc.org/indi/retro/MPI_LEMON.html" target="_blank" rel="noreferrer">LEMON</a>
            <a href="https://zenodo.org/records/5573921" target="_blank" rel="noreferrer">CardioMechanics · CC BY-NC 4.0</a>
            <a href="https://zenodo.org/records/10047292" target="_blank" rel="noreferrer">TotalSegmentator · CC BY 4.0</a>
          </nav>
        </footer>
      </div>
    </main>
  );
}
