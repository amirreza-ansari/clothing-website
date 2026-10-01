import Link from "next/link";
import { ArrowUpLeft } from "lucide-react";
import type { SiteContent } from "@/types/site-content";
import { getAboutCopy } from "@/lib/about-content";
import AboutMotion from "./AboutMotion";
import AboutVisual from "./AboutVisual";
import styles from "./about.module.css";

export default function AboutPreview({ content, title }: { content: SiteContent; title: string }) {
  const copy = getAboutCopy(content);
  if (!copy) return null;
  return (
    <AboutMotion className={styles.about}>
      <section className={styles.preview} aria-labelledby="about-preview-title" data-about-preview="">
        <div className={styles.previewCopy} data-about-reveal="">
          <span className={styles.eyebrow}>آشنایی با لپ ایران</span>
          <h2 id="about-preview-title">{title}</h2>
          <p>{copy.introduction}</p>
          <Link href="/about" className={styles.textLink}>بیشتر درباره لپ ایران <ArrowUpLeft size={19} aria-hidden="true" /></Link>
        </div>
        <AboutVisual compact />
      </section>
    </AboutMotion>
  );
}
