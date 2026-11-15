import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, ArrowUpLeft, ChevronLeft, Mail, MapPin, MessageCircle, Phone, Plus, Store } from "lucide-react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import JsonLd from "@/components/JsonLd";
import BranchMap from "@/components/contact/BranchMap";
import { pageMetadata, webpageSchema, breadcrumbSchema } from "@/lib/seo";
import { getSiteContent } from "@/lib/site-content";
import { normalizeBranchPhone, persianPhone } from "@/lib/contact-content";
import styles from "@/components/contact/contact.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  path: "/support",
  title: "تماس با ما | نشانی و تلفن شعبه‌های لپ ایران",
  description: "نشانی و شماره تماس شعبه‌های شهر لپتاپ در لامرد، عسلویه و دهشیخ؛ برای مشاوره خرید، مراجعه حضوری و پیگیری سفارش با ما در ارتباط باشید.",
});

export default async function ContactPage() {
  const content = await getSiteContent();
  const branches = content.branches;
  const email = content.email || process.env.SUPPORT_EMAIL?.trim();
  const validEmail = email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
  const rawPhone = normalizeBranchPhone(content.phone || process.env.SUPPORT_PHONE?.trim() || "");
  const generalPhone = /^\+?[0-9]{8,15}$/.test(rawPhone) ? rawPhone : null;

  return (
    <div className="min-h-screen bg-background text-right">
      <Navbar />
      <main className={styles.page}>
        <JsonLd data={{ "@context": "https://schema.org", "@graph": [
          webpageSchema("/support", "تماس با ما", "نشانی و تلفن شعبه‌های فروشگاه و راه‌های ارتباط با ما.", "ContactPage"),
          breadcrumbSchema([{ label: "خانه", href: "/" }, { label: "تماس با ما" }], "/support"),
        ] }} />
        <div className={styles.shell}>
          <nav className={styles.breadcrumb} aria-label="مسیر صفحه"><Link href="/">خانه</Link><ChevronLeft size={14} aria-hidden="true" /><span aria-current="page">تماس با ما</span></nav>
          <section className={styles.hero} aria-labelledby="contact-title">
            <div className={styles.heroCopy}>
              <span className={styles.eyebrow}><span />از یک سلام شروع کنیم</span>
              <h1 id="contact-title">تماس با ما</h1>
              <p className={styles.motto}>آنلاین در کنار شما،<br /><em>از نزدیک، همراه شما.</em></p>
              <p className={styles.intro}>برای انتخاب لپ‌تاپ، پرسیدن یک سؤال یا دیدن محصولات از نزدیک، روی همراهی ما حساب کنید. راه ارتباط با شعبه موردنظرتان همین‌جاست.</p>
              <div className={styles.heroActions}>
                {branches.length > 0 && <a href="#branches" className={styles.primaryButton}>پیدا کردن شعبه<ArrowDown size={18} aria-hidden="true" /></a>}
                <Link href="/account/support" className={styles.heroLink}>ارسال پیام<MessageCircle size={18} aria-hidden="true" /></Link>
              </div>
            </div>
            <div className={styles.network}>
              <div className={styles.orbit} aria-hidden="true" />
              <div className={styles.orbitInner} aria-hidden="true" />
              <div className={styles.networkCenter}><span className={styles.storeIcon}><Store size={38} strokeWidth={1.4} aria-hidden="true" /></span><strong>اینجا، نزدیک شماییم.</strong><span>یک گفت‌وگو، یک انتخاب بهتر</span></div>
              {branches.length > 0 && <div className={styles.cityTags}>{branches.map(branch => <a key={branch.id} href={`#branch-${branch.id}`}><MapPin size={14} aria-hidden="true" />{branch.city}</a>)}</div>}
              <span className={styles.networkCaption}><span />راه‌های ارتباط با فروشگاه</span>
            </div>
          </section>

          <section id="branches" className={styles.branches} aria-labelledby="branches-title">
            <div className={styles.sectionHeading}>
              <div><span className={styles.kicker}>قرار ما، شعبه‌های ما</span><h2 id="branches-title">از نزدیک ببینید، با خیال راحت انتخاب کنید.</h2></div>
              <span className={styles.count}><Store size={16} aria-hidden="true" />{branches.length.toLocaleString("fa-IR")} شعبه</span>
            </div>
            <p className={styles.sectionIntro}>برای هماهنگی مراجعه و اطلاع از موجودی، با شعبه موردنظرتان تماس بگیرید.</p>
            <div className={styles.branchGrid}>
              {branches.map((branch, index) => (
                <article id={`branch-${branch.id}`} key={branch.id} className={styles.branchCard} aria-labelledby={`title-${branch.id}`}>
                  <div className={styles.cardTop}><span className={styles.locationIcon}><MapPin size={24} aria-hidden="true" /></span><span className={styles.branchNumber} aria-hidden="true">{(index + 1).toLocaleString("fa-IR", { minimumIntegerDigits: 2 })}</span></div>
                  <div className={styles.locationLabel}>استان {branch.province}<span />{branch.name}</div>
                  <h3 id={`title-${branch.id}`}>{branch.city}</h3>
                  <address>{branch.address}</address>
                  <div className={styles.cardBottom}>
                    <BranchMap branch={branch} />
                    <span className={styles.phoneLabel}>شماره تماس شعبه</span>
                    <a href={`tel:${normalizeBranchPhone(branch.phone)}`} className={styles.phoneNumber} aria-label={`تماس با ${branch.name} ${branch.city}: ${persianPhone(branch.phone)}`}><bdi dir="ltr">{persianPhone(branch.phone)}</bdi><Phone size={18} aria-hidden="true" /></a>
                    <a className={styles.callButton} href={`tel:${normalizeBranchPhone(branch.phone)}`}>تماس با شعبه<ArrowUpLeft size={18} aria-hidden="true" /></a>
                  </div>
                </article>
              ))}
            </div>
            {!branches.length && <p className={styles.empty}>برای دریافت اطلاعات مراجعه حضوری، از طریق پیام با ما در ارتباط باشید.</p>}
          </section>

          <section className={styles.messagePanel} aria-labelledby="message-title">
            <div className={styles.messageIcon}><MessageCircle size={30} strokeWidth={1.5} aria-hidden="true" /></div>
            <div className={styles.messageCopy}><span className={styles.kicker}>گفت‌وگو ادامه دارد</span><h2 id="message-title">سؤالی دارید یا سفارشی را پیگیری می‌کنید؟</h2><p>از حساب کاربری‌تان پیام بفرستید و پاسخ‌ها را همان‌جا دنبال کنید.</p></div>
            <Link href="/account/support" className={styles.messageButton}>ارسال پیام و پیگیری<ArrowUpLeft size={18} aria-hidden="true" /></Link>
          </section>
          {(validEmail || generalPhone) && <div className={styles.directContact}>
            <span>راه‌های دیگر ارتباط با ما</span>
            {validEmail && <a href={`mailto:${validEmail}`}><Mail size={18} aria-hidden="true" /><bdi>{validEmail}</bdi></a>}
            {generalPhone && <a href={`tel:${generalPhone}`}><Phone size={18} aria-hidden="true" /><bdi dir="ltr">{persianPhone(generalPhone)}</bdi></a>}
          </div>}

          {content.faqs.length > 0 && <section className={styles.faqSection} aria-labelledby="faq-title">
            <div><span className={styles.kicker}>قبل از تماس</span><h2 id="faq-title">شاید پاسخ شما<br />همین‌جا باشد.</h2><p>پاسخ پرسش‌های پرتکرار درباره خرید، پرداخت و دریافت سفارش.</p><Link href="/blog">راهنماهای خرید<ArrowUpLeft size={16} aria-hidden="true" /></Link></div>
            <div className={styles.faqList}>{content.faqs.map(({ question, answer }, index) => <details key={`${question}-${index}`}><summary>{question}<Plus size={18} aria-hidden="true" /></summary><p>{answer}</p></details>)}</div>
          </section>}
        </div>
      </main>
      <Footer />
    </div>
  );
}
