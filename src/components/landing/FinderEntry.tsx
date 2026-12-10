import Link from "next/link";
import { ScanLine, ArrowLeft, Columns3 } from "lucide-react";
export default function FinderEntry() {
  return <section className="shop-finder-entry"><div className="finder-mark" aria-hidden="true"><ScanLine size={36}/></div>
    <div><span className="shop-kicker">راهنمای انتخاب</span><h2>لپ‌تاپ مناسب من</h2><p>از کاربرد و بودجه شروع کنید و مدل‌های مناسب را کنار هم ببینید.</p></div>
    <div className="finder-actions"><Link className="shop-button" href="/laptop-finder">شروع انتخاب <ArrowLeft size={16}/></Link><Link className="shop-text-link" href="/laptop-finder?mode=compare"><Columns3 size={16}/>مقایسه لپ‌تاپ‌ها</Link></div></section>;
}
