import Link from "next/link";

import styles from "./home.module.css";

export default function HomePage() {
  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <p className={styles.eyebrow}>
          <span className={styles.eyebrowDot} aria-hidden />
          Локальный маркетинг · свой дизайн
        </p>
        <h1 className={styles.heroTitle}>
          Сайт клиента <span>Nexus Corp</span>
        </h1>
        <p className={styles.lead}>
          Тёмная тема и этот каркас — только здесь. Если path есть в manifest
          Snoika, middleware отдаёт страницу с :3001, а адресная строка
          остаётся <strong>localhost:3000</strong>.
        </p>

        <div className={styles.compare}>
          <article className={`${styles.card} ${styles.cardLocal}`}>
            <p className={styles.cardLabel}>Локально · не в manifest</p>
            <h2>Свой UI</h2>
            <p>
              Роуты вроде <code>/</code> и <code>/about</code> — полностью ваш
              Next.js, другая палитра и вёрстка.
            </p>
          </article>
          <article className={`${styles.card} ${styles.cardProxy}`}>
            <p className={styles.cardLabel}>Прокси · из manifest</p>
            <h2>Дизайн template</h2>
            <p>
              Например <code>/topics/yoga</code> — внешне сайт GetSol (светлый
              template), но URL по-прежнему на порту 3000.
            </p>
          </article>
        </div>

        <div className={styles.samples}>
          <Link href="/about" className={`${styles.sampleLink} ${styles.sampleLocal}`}>
            /about — локальная страница
          </Link>
          <Link
            href="/topics/yoga"
            className={`${styles.sampleLink} ${styles.sampleProxy}`}
          >
            /topics/yoga
          </Link>
          <Link
            href="/topics/breathing"
            className={`${styles.sampleLink} ${styles.sampleProxy}`}
          >
            /topics/breathing
          </Link>
        </div>

        <pre className={styles.flow}>
          <strong>Проверка:</strong> открой /about → тёмный Nexus + жёлтая лента.
          {"\n"}
          затем /topics/yoga → другой сайт (template), URL без :3001.
        </pre>
      </div>
    </div>
  );
}