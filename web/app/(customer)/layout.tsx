import Link from "next/link";

import chrome from "./site-chrome.module.css";

export default function CustomerLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div
      className={chrome.shell}
      style={
        {
          "--chrome-bg": "#0f172a",
          "--chrome-fg": "#f8fafc",
          "--chrome-muted": "#94a3b8",
          "--chrome-border": "rgba(255, 255, 255, 0.12)",
        } as React.CSSProperties
      }
    >
      <div className={chrome.demoRibbon}>
        Демо: этот каркас только на локальных страницах (:3000). Path из manifest
        открывает дизайн blog-template без смены URL.
      </div>
      <header className={chrome.header}>
        <Link href="/" className={chrome.logo}>
          <span className={chrome.logoMark}>NX</span>
          Nexus Corp
          <span className={chrome.portBadge}>localhost:3000</span>
        </Link>
        <nav className={chrome.nav} aria-label="Main">
          <Link href="/">Главная</Link>
          <Link href="/about">О компании</Link>
          <a href="/topics/yoga">Прокси: /topics/yoga</a>
          <a href="/topics/meditation">Прокси: meditation</a>
        </nav>
      </header>
      <main className={chrome.main}>{children}</main>
      <footer className={chrome.footer}>
        Marketing proxy lab — клиентский сайт (не Snoika template)
      </footer>
    </div>
  );
}