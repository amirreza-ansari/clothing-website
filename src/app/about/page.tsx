import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDown, ArrowUpLeft, BookOpen, Headphones, Mail, MapPin, Phone } from "lucide-react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import JsonLd from "@/components/JsonLd";
import AboutVisual from "@/components/about/AboutVisual";
import styles from "@/components/about/about.module.css";
import { getSiteContent } from "@/lib/site-content";
import { getAboutCopy } from "@/lib/about-content";
import { absoluteUrl, breadcrumbSchema, pageMetadata, organizationSchema } from "@/lib/seo";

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
  { title: "از نیاز شما شروع می‌کنیم", text: "از اولین لپ‌تاپ دانشجویی تا سیستم طراحی، می‌توانید گزینه‌ها را با توجه به کار و بودجه‌تان پیدا کنید." },
  { title: "جزئیات را روشن می‌کنیم", text: "مشخصات فنی، قیمت و شرایط خرید را کنار هم می‌بینید تا تفاوت مدل‌ها را بهتر بشناسید." },
  { title: "برای پرسش‌هایتان وقت می‌گذاریم", text: "اگر بین چند مدل مانده‌اید، می‌توانید پیش از خرید با پشتیبانی لپ ایران صحبت کنید." },
];

function Line({ children }: { children: React.ReactNode }) {
  return <span className={styles.mask}><span data-line="">{children}</span></span>;
}

export default async function AboutPage() {
  const content = await getSiteContent();
  const copy = getAboutCopy(content);
  if (!copy) notFound();
  const rawPhone = content.phone.trim() || process.env.SUPPORT_PHONE?.trim();
  const phone = rawPhone && /^\+?[0-9]{8,15}$/.test(rawPhone) ? rawPhone : null;
  const breadcrumbs = [{ label: "خانه", href: "/" }, { label: copy.title }];
  return (
    <div className={styles.page}>
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        { "@type": "AboutPage", "@id": absoluteUrl("/about#webpage"), url: absoluteUrl("/about"), name: copy.title, description: copy.introduction, inLanguage: "fa-IR", about: { "@id": absoluteUrl("/#organization") }, breadcrumb: { "@id": absoluteUrl("/about#breadcrumb") } },
        organizationSchema(content),
        { ...breadcrumbSchema(breadcrumbs, "/about"), "@id": absoluteUrl("/about#breadcrumb") },
      ] }} />
      <Navbar />
      <main className={styles.about}>
        <div className={styles.studio}>
          <AboutVisual />
          <div className={styles.chapters}>
            <section className={styles.chapter} data-chapter="opening" aria-labelledby="about-title">
              <span className={styles.kicker}>فروشگاه تخصصی لپ‌تاپ و سخت‌افزار</span>
              <h1 id="about-title"><Line>{copy.title}</Line></h1>
              <p className={styles.motto}>فناوری، نزدیک‌تر به شما</p>
              <p className={styles.intro}>{copy.introduction}</p>
              <a className={styles.explore} href={copy.story.length ? "#our-story" : "#our-values"}>
                <span><ArrowDown size={20} aria-hidden="true" /></span>
                {copy.story.length ? "داستان ما را بخوانید" : "با نگاه ما آشنا شوید"}
              </a>
            </section>
            {copy.story.length > 0 && (
              <section id="our-story" className={styles.chapter} data-chapter="story" aria-labelledby="story-title">
                <span className={styles.kicker}>داستان ما</span>
                <h2 id="story-title"><Line>پشت هر انتخاب،</Line>{" "}<Line><em>یک داستان است.</em></Line></h2>
                {copy.story.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
              </section>
            )}
            <section id="our-values" className={styles.chapter} data-chapter="values" aria-labelledby="values-title">
              <span className={styles.kicker}>نگاه ما به انتخاب</span>
              <h2 id="values-title"><Line>برای یک <em>انتخاب آگاهانه</em></Line></h2>
              <ol className={styles.values}>
                {values.map(({ title, text }, index) => (
                  <li key={title}>
                    <span aria-hidden="true">{(index + 1).toLocaleString("fa-IR", { minimumIntegerDigits: 2 })}</span>
                    <div><h3>{title}</h3><p>{text}</p></div>
                  </li>
                ))}
              </ol>
            </section>
            <section className={styles.chapter} data-chapter="finale" aria-labelledby="closing-title">
              <span className={styles.kicker}>همراه شما در لپ ایران</span>
              <h2 id="closing-title"><Line>انتخاب بعدی شما</Line>{" "}<Line><em>از اینجا شروع می‌شود.</em></Line></h2>
              <div className={styles.actions}>
                <Link href="/products">مشاهده محصولات <ArrowUpLeft size={20} aria-hidden="true" /></Link>
                <Link href="/blog"><BookOpen size={18} aria-hidden="true" />راهنمای خرید</Link>
                <Link href="/support"><Headphones size={18} aria-hidden="true" />ارتباط با پشتیبانی</Link>
              </div>
            </section>
          </div>
        </div>
        {(phone || content.email || content.address) && <div className={styles.contact} data-contact="">
          {phone && <a href={`tel:${phone}`}><Phone aria-hidden="true" /><span className="sr-only">تلفن فروشگاه: </span><bdi dir="ltr">{phone.replace(/\d/g, digit => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)])}</bdi></a>}
          {content.email && <a href={`mailto:${content.email}`}><Mail aria-hidden="true" /><bdi>{content.email}</bdi></a>}
          {content.address && <p><MapPin aria-hidden="true" />{content.address}</p>}
        </div>}
      </main>
      <Footer />
    </div>
  );
}
