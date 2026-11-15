import Link from "next/link";
import { connection } from "next/server";
import { Mail, Phone, MapPin, ArrowUpLeft } from "lucide-react";
import { getSiteContent } from "@/lib/site-content";
import BrandLogo from "@/components/brand/BrandLogo";
import { aboutFooterLinks } from "@/lib/about-content";
export default async function Footer() {
  // The footer also renders on framework error/404 routes during builds.
  // Read editable store content only once there is an incoming request.
  await connection();
  const content = await getSiteContent();
  const phone = content.phone.trim() || process.env.SUPPORT_PHONE?.trim();
  const validPhone = phone && /^\+?[0-9]{8,15}$/.test(phone) ? phone : null;
  return (
    <footer className='relative mt-8 border-t sm:mt-12 border-border/70 bg-card before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-l before:from-transparent before:via-primary/40 before:to-transparent'>
      <div className='mx-auto grid max-w-7xl gap-6 px-4 py-7 sm:gap-8 sm:py-12 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_auto]'>
        <div>
          <Link
            href='/'
            className='mb-3 inline-flex max-w-full rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring'
          >
            <BrandLogo name={content.storeName} />
          </Link>
          <p className='text-xs leading-7 sm:text-sm sm:leading-8 text-muted-foreground'>
            {content.description}
          </p>
        </div>
        <div>
          <h2 className='mb-3 text-sm font-bold sm:text-base'>دسترسی سریع</h2>
          <nav
            aria-label='پیوندهای پایین صفحه'
            className='grid grid-cols-2 gap-x-3 gap-y-1'
          >
            {aboutFooterLinks(content).map((link, index) => (
              <Link
                key={index}
                href={link.href}
                className='flex min-h-10 items-center gap-1 text-xs sm:text-sm text-muted-foreground hover:text-primary'
              >
                {link.label}
                <ArrowUpLeft className='size-3' />
              </Link>
            ))}
          </nav>
        </div>
        <div>
          <h2 className='mb-3 text-sm font-bold sm:text-base'>
            ارتباط با فروشگاه
          </h2>
          <div className='space-y-3 text-xs sm:text-sm text-muted-foreground'>
            {validPhone && (
              <a
                href={`tel:${validPhone}`}
                className='flex min-h-14 min-w-0 items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 px-3 py-2 text-primary transition-colors hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring'
              >
                <Phone aria-hidden='true' className='size-5 shrink-0' />
                <span className='flex min-w-0 flex-col gap-1'>
                  <span className='text-xs'>تماس با فروشگاه</span>
                  <bdi dir='ltr' className='text-base font-bold'>
                    {validPhone.replace(
                      /\d/g,
                      (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)],
                    )}
                  </bdi>
                </span>
              </a>
            )}
            {content.email && (
              <a
                href={`mailto:${content.email}`}
                className='flex min-w-0 items-center gap-2 [overflow-wrap:anywhere]'
              >
                <Mail className='size-4' />
                <bdi>{content.email}</bdi>
              </a>
            )}
            {content.address && (
              <p className='flex items-start gap-2 leading-7'>
                <MapPin className='mt-1 size-4 shrink-0' />
                {content.address}
              </p>
            )}
            <Link href='/support' className='inline-block text-primary'>
              تماس با ما و نشانی شعبه‌ها
            </Link>
          </div>
        </div>
        <div>
          <h2 className='mb-3 text-sm font-bold sm:text-base'>
            نماد اعتماد الکترونیکی
          </h2>
          <div className='w-fit rounded-2xl border border-border bg-white p-3'>
            <a
              referrerPolicy='origin'
              href='https://trustseal.enamad.ir/?id=7870012&Code=JTHjnFUSjtxXcytUJdcQcW24gjMOOC3R'
              target='_blank'
              rel='noopener'
              className='block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring'
            >
              {/* eNAMAD requires a direct image request with the site's origin. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                referrerPolicy='origin'
                src='/images/enamad-icon.png?id=7870012&Code=JTHjnFUSjtxXcytUJdcQcW24gjMOOC3R'
                alt='نماد اعتماد الکترونیکی (اینماد)'
                {...{ code: "JTHjnFUSjtxXcytUJdcQcW24gjMOOC3R" }}
                className='size-32 cursor-pointer object-contain'
              />
            </a>
          </div>
        </div>
      </div>
      <div className='border-t border-border px-4 py-4 text-center text-xs text-muted-foreground'>
        ©{" "}
        {new Intl.DateTimeFormat("fa-IR", { year: "numeric" }).format(
          new Date(),
        )}{" "}
        تمامی حقوق برای {content.storeName} محفوظ است.
      </div>
    </footer>
  );
}
