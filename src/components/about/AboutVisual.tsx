import Image from "next/image";
import { Cpu, Sparkles, ScanLine } from "lucide-react";
import styles from "./about.module.css";

export default function AboutVisual({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`${styles.visual} ${compact ? styles.visualCompact : ""}`} aria-hidden="true">
      <div className={styles.visualGrid} />
      <span className={styles.visualCaption}><span /> از نیاز شما، تا انتخاب شما</span>
      <svg className={styles.circuits} viewBox="0 0 600 600" fill="none">
        <path data-about-circuit="" pathLength="1" strokeDasharray="1" d="M0 160h75l45 45h65M600 390h-68l-55 55h-82M105 600v-62l55-55" stroke="currentColor" />
      </svg>
      <div className={styles.tilt} data-about-tilt="">
        <Image src="/images/about/laptop.svg" alt="" width={720} height={620} className={styles.laptop} loading={compact ? "lazy" : "eager"} />
        <span className={`${styles.visualChip} ${styles.chipTop}`}><Cpu size={21} /><span>قدرت برای ساختن<small>لپ‌تاپ و سخت‌افزار</small></span></span>
        <span className={`${styles.visualChip} ${styles.chipBottom}`}><ScanLine size={20} /><span>جزئیات، پیش از انتخاب<small>نگاهی دقیق‌تر به فناوری</small></span></span>
      </div>
      <div className={styles.visualFooter}><Sparkles size={15} /><span>انتخاب هوشمند فناوری</span><span className={styles.visualLine} /></div>
    </div>
  );
}
