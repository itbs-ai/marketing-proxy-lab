"use client";

import { useEffect, useState } from "react";

import styles from "./about.module.css";

export function LocalProofClient() {
  const [tick, setTick] = useState(0);
  const [href, setHref] = useState("");

  useEffect(() => {
    setHref(window.location.href);
    setTick(1);
    const id = window.setInterval(() => {
      setTick((value) => value + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div
      id="nexus-local-client-bundle"
      className={styles.proofClient}
      data-local-proof="client-component"
    >
      <span className={styles.proofIcon} aria-hidden>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 2 4 6v6c0 5 3.4 9.4 8 10 4.6-.6 8-5 8-10V6l-8-4z"
            fill="#c2410c"
          />
          <path
            d="m9 12 2 2 4-4"
            stroke="#fff7ed"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <div>
        <strong>Клиентский React (chunk с /about)</strong>
        <p>
          Таймер: <code>{tick}</code> с · URL: <code>{href || "…"}</code>
        </p>
        <p className={styles.proofHint}>
          На проксируемом <code>/topics/yoga</code> этого блока и оранжевой
          ленты быть не должно.
        </p>
      </div>
    </div>
  );
}