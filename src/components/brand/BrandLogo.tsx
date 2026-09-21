import Image from "next/image";
import { cn } from "@/lib/utils";
import styles from "./BrandLogo.module.css";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn(styles.mark, className)}>
      <Image
        src="/images/website-icon.png"
        alt=""
        width={1774}
        height={887}
        sizes="112px"
        className={styles.image}
        loading="eager"
      />
    </span>
  );
}

export default function BrandLogo({
  name = "لپ ایران",
  tagline,
  className,
  inverse = false,
}: {
  name?: string;
  tagline?: string;
  className?: string;
  inverse?: boolean;
}) {
  return (
    <span dir="rtl" className={cn(styles.logo, inverse && styles.inverse, className)}>
      <BrandMark />
      <span className={styles.wordmark}>
        <span className={styles.name}>{name}</span>
        {tagline && <span className={styles.tagline}>{tagline}</span>}
      </span>
    </span>
  );
}
