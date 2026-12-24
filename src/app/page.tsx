import Link from "next/link";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <span className={styles.brand}>Outreach Assistant</span>
        <a
          href="https://github.com/lightsage88/outreach-assistant"
          target="_blank"
          rel="noopener noreferrer"
        >
          GitHub
        </a>
      </header>

      <section className={styles.hero}>
        <p className={styles.eyebrow}>
          A real-world project by Adrian Rosales
        </p>
        <h1>Personalized outreach without the busywork.</h1>
        <p className={styles.description}>
          Turn spreadsheet contacts into individualized, validated email
          drafts. Customize templates, catch missing details, preview the
          results, and export your campaign.
        </p>
        <p className={styles.note}>
          Try the public demo with fictional contacts. No Gmail connection
          is needed, and no emails will be sent.
        </p>
        <div className={styles.actions}>
          <Link href="/demo" className={styles.primary}>
            Try the interactive demo
          </Link>
          <a
            href="https://github.com/lightsage88/outreach-assistant"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.secondary}
          >
            Explore the source code
          </a>
        </div>
      </section>

      <section className={styles.features}>
        <h2>Explore the workflow</h2>
        <div className={styles.grid}>
          <article>
            <h3>Import contacts</h3>
            <p>
              Paste tab-separated spreadsheet data, including your own
              custom columns.
            </p>
          </article>
          <article>
            <h3>Personalize messages</h3>
            <p>
              Use recipient-specific template fields to make every
              message feel intentional.
            </p>
          </article>
          <article>
            <h3>Validate and preview</h3>
            <p>
              Spot missing information and review formatted messages
              before creating or exporting drafts.
            </p>
          </article>
          <article>
            <h3>Export campaign data</h3>
            <p>
              Download ready-to-use campaign data as CSV. The private
              development workspace also supports Gmail draft creation.
            </p>
          </article>
        </div>
      </section>

      <footer className={styles.footer}>
        Built with Next.js, React, TypeScript, Zod, and Papa Parse.
        {" "}Created by Adrian Rosales.
      </footer>
    </main>
  );
}
