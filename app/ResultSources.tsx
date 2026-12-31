"use client";

import { useRef } from "react";
import { resultSources, type ResultId } from "./data/resultSources";
import styles from "./ResultSources.module.css";

type Props = {
  result: ResultId;
  profile: { id: string; A: number; D: number };
};

export default function ResultSources({ result, profile }: Props) {
  const modal = useRef<HTMLDialogElement>(null);
  const entry = resultSources(result, profile);

  function downloadNote() {
    // Build on demand. Keep the caveat and the sources together, and never
    // carry arbitrary visitor-supplied query parameters into an exported note.
    const query = new URLSearchParams({ slide: result });
    if (result === "question") query.set("participant", profile.id);
    const lines = [
      "# HumanVector Atlas · " + entry.title,
      entry.status + " · " + entry.sample,
      entry.reading,
      "## Limits",
      entry.limit,
      "## Sources",
      ...entry.sources.map(({ label, href }) => "- [" + label + "](" + new URL(href, window.location.origin).href + ")"),
      "[Open this result](" + window.location.origin + "/results/?" + query + ")",
      "For research use only.",
    ];
    const file = new Blob([lines.join("\n\n") + "\n"], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(file);
    const download = document.createElement("a");
    download.href = url;
    download.download = "humanvector-" + result + (result === "question" ? "-" + profile.id : "") + ".md";
    download.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <>
      <button
        type="button"
        className={styles.trigger}
        aria-haspopup="dialog"
        onClick={() => modal.current?.showModal()}
      >
        <svg viewBox="0 0 18 18" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M2 3h9v9H2zM6 15h9V6M4 6h5M4 9h3" />
        </svg>
        Trace result
      </button>
      <dialog ref={modal} aria-labelledby="trace-heading" className={styles.dialog}>
        <div className={styles.bar}>
          <span>{entry.status}</span>
          <button type="button" onClick={() => modal.current?.close()}>Close <span aria-hidden="true">×</span></button>
        </div>
        <section className={styles.body}>
          <h2 id="trace-heading">{entry.title}</h2>
          <p className={styles.sample}>{entry.sample}</p>
          <p>{entry.reading}</p>
          <div className={styles.limit}>
            <h3>Limits</h3>
            <p>{entry.limit}</p>
          </div>
          <h3>Source files</h3>
          <ul>
            {entry.sources.map(({ label, href }) => (
              <li key={href}>
                <a href={href} target="_blank" rel="noreferrer">
                  {label}<span aria-hidden="true">↗</span>
                </a>
              </li>
            ))}
          </ul>
          <div className={styles.save}>
            <button type="button" onClick={downloadNote}>Save evidence note</button>
            <span>Markdown · Includes limits and source links</span>
          </div>
        </section>
      </dialog>
    </>
  );
}
