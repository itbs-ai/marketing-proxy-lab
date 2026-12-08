import Link from "next/link";

import { LocalProofClient } from "./LocalProofClient";
import { LocalProofScript } from "./LocalProofScript";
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
        <section className={styles.proofPanel} aria-labelledby="proof-heading">
          <h2 id="proof-heading">Маркеры «только локально»</h2>
          <p>
            Если открыть <code>/topics/yoga</code>, ниже ничего из этого не
            должно появиться — там другой HTML, шрифты Sol и нет оранжевой
            полосы Nexus.
          </p>

          <div className={styles.proofGrid}>
            <figure className={styles.proofFigure}>
              <img
                src="/local/nexus-badge.svg"
                width={96}
                height={96}
                alt="Локальный SVG badge Nexus"
                className={styles.proofImg}
              />
              <figcaption>
                <code>/local/nexus-badge.svg</code> — статика из{" "}
                <code>public/</code> клиента
              </figcaption>
            </figure>

            <div className={styles.proofIcons}>
              <div className={styles.iconCard}>
                <span className={styles.iconGlyph} aria-hidden>
                  ◆
                </span>
                CSS-иконка
              </div>
              <div className={styles.iconCard}>
                <svg
                  className={styles.iconSvg}
                  viewBox="0 0 32 32"
                  aria-hidden
                >
                  <rect width="32" height="32" rx="8" fill="#292524" />
                  <path
                    d="M8 22V10h4l6 8 6-8h4v12h-4v-7l-5 6-5-6v7H8z"
                    fill="#fbbf24"
                  />
                </svg>
                Inline SVG
              </div>
              <div
                className={styles.iconCard}
                style={{
                  backgroundImage: "url(/local/pattern-tile.svg)",
                }}
              >
                CSS background
              </div>
            </div>
          </div>

          <LocalProofClient />
          <LocalProofScript />

          <ul className={styles.checklist}>
            <li>Шапка с бейджем «NX» и тёмным chrome</li>
            <li>Оранжевый hero и этот бежевый фон</li>
            <li>
              Запросы в Network к <code>/local/*</code> и{" "}
              <code>/_next/static/chunks/app/(customer)/about/*</code>
            </li>
            <li>
              Нет <code>/blog-assets/</code> и Sol logo с getsol.app на этой
              странице
            </li>
          </ul>
        </section>

        <h2>Зачем два разных локальных экрана</h2>
        <p>
          Главная — тёмный tech-лендинг, эта страница — тёплый корпоративный
          стиль. Оба живут только на вашем Next и не попадают в published-paths.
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
          Откройте ссылку на topic в шапке: оформление сменится на template, но
          домен в строке не изменится.
        </p>

        <p className={styles.note}>
          Если topic отдаёт 500 — проверьте <code>PM_CONTENT_*</code> на
          template. Manifest и proxy при этом уже работают.
        </p>

        <Link href="/" className={styles.back}>
          ← На главную (тёмная тема)
        </Link>
      </div>
    </div>
  );
}