import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDown, ArrowUpLeft, ChevronLeft, Cpu, Headphones, Laptop, Mail, MapPin, Mouse, Phone, ScanLine, SlidersHorizontal, Sparkles, BookOpen } from "lucide-react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import JsonLd from "@/components/JsonLd";
import AboutMotion from "@/components/about/AboutMotion";
import AboutVisual from "@/components/about/AboutVisual";
import styles from "@/components/about/about.module.css";
import { getSiteContent } from "@/lib/site-content";
import { getAboutCopy } from "@/lib/about-content";
import { absoluteUrl, breadcrumbSchema, pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const copy = getAboutCopy(await getSiteContent());
  if (!copy) notFound();
  return pageMetadata({
    title: `${copy.title} | انتخاب هوشمند فناوری`,
    description: copy.introduction.replace(/\s+/g, " ").slice(0, 170),
    path: "/about", image: "/images/about/social.png",
  });
}

const values = [
  { icon: ScanLine, title: "جزئیات، قبل از تصمیم", text: "مشخصات فنی، امکانات و شرایط هر محصول را بررسی کنید؛ یک انتخاب خوب از شناخت دقیق شروع می‌شود." },
  { icon: SlidersHorizontal, title: "انتخاب به سبک شما", text: "نیاز و بودجه شما نقطه شروع است. با فیلترهای فروشگاه، گزینه‌های نزدیک‌تر به خواسته‌تان را پیدا کنید." },
  { icon: Headphones, title: "راهی برای پرسیدن", text: "برای پرسش‌های مربوط به انتخاب و خرید، به بخش پشتیبانی سر بزنید و راه‌های ارتباط با فروشگاه را ببینید." },
];
const steps = [
  { title: "نیازتان را پیدا کنید", text: "برای کار، یادگیری، طراحی یا بازی؟ از کاری که می‌خواهید انجام دهید شروع کنید.", href: "/blog", cta: "خواندن راهنمای خرید" },
  { title: "جزئیات را کنار هم بگذارید", text: "مشخصات، قیمت و شرایط محصولات را بخوانید و گزینه‌های مناسب را بررسی کنید.", href: "/products", cta: "دیدن محصولات" },
  { title: "با آگاهی انتخاب کنید", text: "پیش از نهایی کردن انتخاب، پاسخ پرسش‌هایتان را در بخش پشتیبانی پیدا کنید.", href: "/support", cta: "راهنمایی و پشتیبانی" },
];

export default async function AboutPage() {
  const content = await getSiteContent();
  const copy = getAboutCopy(content);
  if (!copy) notFound();
  const rawPhone = content.phone.trim() || process.env.SUPPORT_PHONE?.trim();
  const phone = rawPhone && /^\+?[0-9]{8,15}$/.test(rawPhone) ? rawPhone : null;
  const breadcrumbs = [{ label: "خانه", href: "/" }, { label: copy.title }];
  return (
    <div className="min-h-screen bg-background">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        { "@type": "AboutPage", "@id": absoluteUrl("/about#webpage"), url: absoluteUrl("/about"), name: copy.title, description: copy.introduction, inLanguage: "fa-IR", about: { "@id": absoluteUrl("/#organization") }, breadcrumb: { "@id": absoluteUrl("/about#breadcrumb") } },
        { "@type": "Organization", "@id": absoluteUrl("/#organization"), name: "لپ ایران", url: absoluteUrl("/"), logo: absoluteUrl("/images/website-icon.png"), ...(phone ? { telephone: phone } : {}), ...(content.email ? { email: content.email } : {}) },
        { ...breadcrumbSchema(breadcrumbs, "/about"), "@id": absoluteUrl("/about#breadcrumb") },
      ] }} />
      <Navbar />
      <main>
        <AboutMotion className={styles.about}>
          <div className={styles.shell}>
            <nav className={styles.breadcrumb} aria-label="مسیر صفحه"><Link href="/">خانه</Link><ChevronLeft size={13} aria-hidden="true" /><span aria-current="page">{copy.title}</span></nav>
            <section className={styles.hero} aria-labelledby="about-title">
              <div className={styles.heroCopy}>
                <span className={styles.eyebrow} data-about-reveal="">فناوری، نزدیک‌تر به شما</span>
                <h1 id="about-title" className={styles.heroTitle} data-about-reveal="1">{copy.title}</h1>
                <div className={styles.heroMotto} data-about-reveal="2">برای فردایی که<br />با <em>انتخاب شما</em> ساخته می‌شود.</div>
                <p data-about-reveal="3">{copy.introduction}</p>
                <div className={styles.actions} data-about-reveal="4">
                  <Link className={styles.primaryLink} href="/products">دنیای محصولات <ArrowUpLeft size={18} aria-hidden="true" /></Link>
                  <Link className={styles.textLink} href={copy.story.length ? "#our-story" : "#our-values"}>{copy.story.length ? "داستان ما را بخوانید" : "نگاه ما به انتخاب"}<ArrowDown size={16} aria-hidden="true" /></Link>
                </div>
                <div className={styles.heroNote}><Sparkles size={16} aria-hidden="true" />برای کار، یادگیری، خلاقیت و لحظه‌های بازی</div>
              </div>
              <AboutVisual />
            </section>
            <div className={styles.chapterStrip} aria-label="دنیای لپ ایران">
              <span><Laptop aria-hidden="true" />لپ‌تاپ برای هر نیاز</span><span><Cpu aria-hidden="true" />سخت‌افزار و تجهیزات</span><span><Mouse aria-hidden="true" />لوازم جانبی کاربردی</span><span><BookOpen aria-hidden="true" />راهنمای انتخاب و خرید</span>
            </div>
            {copy.story.length > 0 && <section id="our-story" className={styles.story} aria-labelledby="story-title">
              <div data-about-reveal=""><span className={styles.eyebrow}>داستان ما</span><h2 id="story-title" className={styles.sectionTitle}>فقط یک دستگاه نیست؛<br />شروع یک امکان تازه است.</h2><span className={styles.storyFoot}>نگاه ما به دنیای فناوری</span></div>
              <div className={styles.storyText} data-about-reveal="1">{copy.story.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>
            </section>}
          </div>
          <section id="our-values" className={styles.values} aria-labelledby="values-title">
            <div className={styles.shell}>
              <div className={styles.sectionHeader} data-about-reveal=""><div><span className={styles.eyebrow}>نگاه ما به انتخاب</span><h2 id="values-title" className={styles.sectionTitle}>انتخاب خوب، اتفاقی نیست.</h2></div><p>از اولین جست‌وجو تا تصمیم نهایی، این‌ها چیزهایی هستند که به آن‌ها اهمیت می‌دهیم.</p></div>
              <div className={styles.valueGrid}>{values.map(({ icon: Icon, title, text }, index) => <article key={title} className={`${styles.valueCard} ${index === 0 ? styles.valueFeatured : ""}`} data-about-reveal={index}>
                <span className={styles.valueNumber} aria-hidden="true">{(index + 1).toLocaleString("fa-IR", { minimumIntegerDigits: 2 })}</span><Icon aria-hidden="true" /><h3>{title}</h3><p>{text}</p>
              </article>)}</div>
            </div>
          </section>
          <div className={styles.shell}>
            <section className={styles.journey} aria-labelledby="journey-title">
              <div data-about-reveal=""><span className={styles.eyebrow}>از جست‌وجو تا انتخاب</span><h2 id="journey-title" className={styles.sectionTitle}>مسیر شما، روشن‌تر از همیشه.</h2></div>
              <div className={styles.journeyGrid}>{steps.map((step, index) => <article key={step.href} className={styles.step} data-about-reveal={index}>
                <span className={styles.stepNumber} aria-hidden="true">{(index + 1).toLocaleString("fa-IR", { minimumIntegerDigits: 2 })}</span><h3>{step.title}</h3><p>{step.text}</p><Link href={step.href} className={styles.textLink}>{step.cta}<ArrowUpLeft size={16} aria-hidden="true" /></Link>
              </article>)}</div>
            </section>
            <section className={styles.closing} aria-labelledby="closing-title" data-about-reveal="">
              <div><span className={styles.eyebrow}>انتخاب بعدی، از اینجا</span><h2 id="closing-title">برای ایده بعدی‌تان آماده‌اید؟</h2><p>ابزار مناسب را پیدا کنید و به چیزی که در ذهن دارید، نزدیک‌تر شوید.</p></div>
              <div className={styles.actions}><Link className={styles.primaryLink} href="/products">کشف محصولات <ArrowUpLeft size={18} aria-hidden="true" /></Link><Link className={styles.textLink} href="/support">ارتباط با پشتیبانی <Headphones size={17} aria-hidden="true" /></Link></div>
            </section>
            {(phone || content.email || content.address) && <div className={styles.contact}>
              {phone && <a href={`tel:${phone}`}><Phone aria-hidden="true" /><span className="sr-only">تلفن فروشگاه: </span><bdi dir="ltr">{phone.replace(/\d/g, digit => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)])}</bdi></a>}
              {content.email && <a href={`mailto:${content.email}`}><Mail aria-hidden="true" /><bdi>{content.email}</bdi></a>}
              {content.address && <p><MapPin aria-hidden="true" />{content.address}</p>}
            </div>}
          </div>
        </AboutMotion>
      </main>
      <Footer />
    </div>
  );
}
