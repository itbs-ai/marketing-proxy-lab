import Link from "next/link";

import styles from "./about.module.css";

export default function AboutPage() {
  return (
    <div className={styles.page}>
      <section className={styles.heroBand}>
        <div className={styles.heroInner}>
          <p className={styles.heroLabel}>Локальный роут · не в manifest</p>
          <h1 className={styles.heroTitle}>О компании Nexus</h1>
          <p className={styles.heroText}>
            Светлая «редакционная» страница — намеренно не похожа на главную и
            на проксируемый GetSol-template. Так видно, что маркетинг остаётся у
            клиента.
          </p>
        </div>
      </section>

      <div className={styles.content}>
        <h2>Зачем два разных локальных экрана</h2>
        <p>
          Главная — тёмный tech-лендинг, эта страница — тёплый корпоративный
          стиль. Оба живут только на порту 3000 и не попадают в published-paths.
        </p>

        <div className={styles.stats}>
          <div className={styles.stat}>
            <strong>2</strong>
            <span>локальных URL</span>
          </div>
          <div className={styles.stat}>
            <strong>∞</strong>
            <span>из manifest</span>
          </div>
          <div className={styles.stat}>
            <strong>1</strong>
            <span>URL в браузере</span>
          </div>
        </div>

        <p>
          Откройте ссылку на topic в шапке: оформление сменится на template с
          :3001, но домен в строке не изменится.
        </p>

        <p className={styles.note}>
          Если topic отдаёт 500 — проверьте <code>PM_CONTENT_*</code> в
          blog-template на :3001. Manifest и proxy при этом уже работают.
        </p>

        <Link href="/" className={styles.back}>
          ← На главную (тёмная тема)
        </Link>
      </div>
    </div>
  );
}