import Link from "next/link";
import Image from "next/image";
import { ArrowUpLeft } from "lucide-react";
import type { SiteContent } from "@/types/site-content";
import { getAboutCopy } from "@/lib/about-content";
import styles from "./about.module.css";

export default function AboutPreview({ content, title }: { content: SiteContent; title: string }) {
  const copy = getAboutCopy(content);
  if (!copy) return null;
  return (
    <section className={styles.preview} aria-labelledby="about-preview-title" data-about-preview="">
      <div className={styles.previewCopy}>
        <span className={styles.kicker}>آشنایی با لپ ایران</span>
        <h2 id="about-preview-title">{title}</h2>
        <p>{copy.introduction}</p>
        <Link href="/about">بیشتر درباره لپ ایران <ArrowUpLeft size={19} aria-hidden="true" /></Link>
      </div>
      <Image src="/images/about/laptop.webp" width={1440} height={1200} sizes="(max-width: 767px) 88vw, 440px" alt="" />
    </section>
  );
}
