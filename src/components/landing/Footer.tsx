import Link from "next/link";
import { connection } from "next/server";
import { Mail, Phone, MapPin, ArrowUpLeft } from "lucide-react";
import { getSiteContent } from "@/lib/site-content";
import BrandLogo from "@/components/brand/BrandLogo";
import { footerCopyright } from "@/lib/footer-content";
import { persianPhone } from "@/lib/contact-content";

export default async function Footer() {
  // Error/404 routes also render this footer during builds.
  await connection();
  const content = await getSiteContent();
  const { footer } = content;
  const logo = footer.logoImage ? (
    // Admin-supplied images can use any validated HTTPS host.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={footer.logoImage} alt={content.storeName} className="max-h-20 max-w-full object-contain" />
  ) : <BrandLogo name={content.storeName} />;
  const trustImage = (
    // eNAMAD requires a direct image request with the site's origin.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      referrerPolicy="origin"
      src={footer.trustImage}
      alt={footer.trustAlt}
      {...(footer.trustCode ? { code: footer.trustCode } : {})}
      className="size-32 object-contain"
    />
  );
  return (
    <footer className="relative mt-8 border-t sm:mt-12 border-border/70 bg-card before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-l before:from-transparent before:via-primary/40 before:to-transparent">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-7 sm:gap-8 sm:py-12 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1.3fr_auto]">
        <div className="min-w-0">
          {footer.logoHref ? (
            <Link href={footer.logoHref} className="mb-3 inline-flex max-w-full rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
              {logo}
            </Link>
          ) : <div className="mb-3">{logo}</div>}
          <p className="text-xs leading-7 sm:text-sm sm:leading-8 text-muted-foreground [overflow-wrap:anywhere]">
            {content.description}
          </p>
        </div>
        {footer.links.length > 0 && (
          <div className="min-w-0">
            {footer.linksTitle && <h2 className="mb-3 text-sm font-bold sm:text-base">{footer.linksTitle}</h2>}
            <nav aria-label={footer.linksTitle || "پیوندهای پایین صفحه"} className="grid grid-cols-2 gap-x-3 gap-y-1">
              {footer.links.map((link, index) => (
                <Link key={index} href={link.href} className="flex min-h-10 items-center gap-1 text-xs sm:text-sm text-muted-foreground hover:text-primary [overflow-wrap:anywhere]">
                  {link.label}
                  <ArrowUpLeft aria-hidden="true" className="size-3 shrink-0" />
                </Link>
              ))}
            </nav>
          </div>
        )}
        <div className="min-w-0">
          {footer.contactTitle && <h2 className="mb-3 text-sm font-bold sm:text-base">{footer.contactTitle}</h2>}
          <div className="space-y-3 text-xs sm:text-sm text-muted-foreground">
            {footer.phones.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {footer.phones.map(phone => (
                  <a key={phone.number} href={`tel:${phone.number}`} className="flex min-h-14 min-w-0 grow basis-36 items-center gap-2 rounded-xl border border-primary/20 bg-primary/5 px-3 py-2 text-primary transition-colors hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                    <Phone aria-hidden="true" className="size-4 shrink-0" />
                    <span className="flex min-w-0 flex-col gap-1">
                      {phone.label && <span className="text-xs [overflow-wrap:anywhere]">{phone.label}</span>}
                      <bdi dir="ltr" className="break-all text-sm font-bold">{persianPhone(phone.number)}</bdi>
                    </span>
                  </a>
                ))}
              </div>
            )}
            {content.email && (
              <a href={`mailto:${content.email}`} className="flex min-w-0 items-center gap-2 [overflow-wrap:anywhere]">
                <Mail aria-hidden="true" className="size-4 shrink-0" />
                <bdi>{content.email}</bdi>
              </a>
            )}
            {content.address && (
              <p className="flex items-start gap-2 leading-7 [overflow-wrap:anywhere]">
                <MapPin aria-hidden="true" className="mt-1 size-4 shrink-0" />
                {content.address}
              </p>
            )}
            {footer.contactLinkLabel && footer.contactLinkHref && (
              <Link href={footer.contactLinkHref} className="inline-block text-primary">{footer.contactLinkLabel}</Link>
            )}
          </div>
        </div>
        {footer.showTrust && footer.trustImage && (
          <div>
            {footer.trustTitle && <h2 className="mb-3 text-sm font-bold sm:text-base">{footer.trustTitle}</h2>}
            <div className="w-fit rounded-2xl border border-border bg-white p-3">
              {content.enamadUrl ? (
                <a referrerPolicy="origin" href={content.enamadUrl} target="_blank" rel="noopener" className="block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                  {trustImage}
                </a>
              ) : trustImage}
            </div>
          </div>
        )}
      </div>
      {footer.copyright && (
        <div className="border-t border-border px-4 py-4 text-center text-xs text-muted-foreground">
          {footerCopyright(footer.copyright, content.storeName)}
        </div>
      )}
    </footer>
  );
}
