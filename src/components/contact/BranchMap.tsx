import { ArrowUpLeft, Navigation } from "lucide-react";
import type { StoreBranch } from "@/types/site-content";
import { branchMapDestination } from "@/lib/contact-content";
import styles from "./contact.module.css";

export default function BranchMap({ branch }: { branch: StoreBranch }) {
  const location = branchMapDestination(branch);
  const mapParams = new URLSearchParams({ q: location, output: "embed", hl: "fa", z: "16" });
  const directionsParams = new URLSearchParams({ api: "1", destination: location });

  return (
    <div className={styles.branchMap}>
      <iframe
        className={styles.mapFrame}
        title={`نقشه ${branch.name} ${branch.city}`}
        src={`https://www.google.com/maps?${mapParams}`}
        width="400"
        height="240"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
      />
      <a
        className={styles.directionsLink}
        href={`https://www.google.com/maps/dir/?${directionsParams}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`مسیریابی به ${branch.name} ${branch.city} (در پنجره جدید)`}
      >
        <Navigation size={16} aria-hidden="true" />
        مسیریابی
        <ArrowUpLeft size={16} aria-hidden="true" />
      </a>
    </div>
  );
}
