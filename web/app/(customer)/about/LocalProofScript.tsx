"use client";

import Script from "next/script";

import styles from "./about.module.css";

export function LocalProofScript() {
  return (
    <>
      <div
        id="nexus-local-script-target"
        className={styles.proofScriptTarget}
      >
        Скрипт ещё не выполнился…
      </div>
      <Script id="nexus-local-proof-script" strategy="afterInteractive">
        {`
(function () {
  var el = document.getElementById("nexus-local-script-target");
  if (!el) return;
  el.textContent = "Inline Script загружен с " + location.pathname + " в " + new Date().toLocaleTimeString();
  el.setAttribute("data-local-proof", "inline-script");
})();
        `}
      </Script>
    </>
  );
}