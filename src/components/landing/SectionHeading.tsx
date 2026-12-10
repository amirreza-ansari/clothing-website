import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function SectionHeading({ label, title, href, action = "مشاهده همه" }: { label: string; title: string; href?: string; action?: string }) {
  return <header className="shop-heading"><div><span className="shop-kicker">{label}</span><h2>{title}</h2></div>
    {href && <Link className="shop-text-link" href={href}>{action}<ArrowLeft size={16} /></Link>}
  </header>;
}
