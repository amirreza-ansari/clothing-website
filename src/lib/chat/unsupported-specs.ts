import { normalizePersian } from "./contracts";

/** These fields are absent from the catalog schema, so even a negative claim is unsupported. */
export function unsupportedSpecAnswer(message: string): string | null {
  const text = normalizePersian(message);
  if (/وزن|(?:کمتر|زیر|حداکثر).*کیلو/u.test(text)) {
    return "وزن کالاها در مشخصات فعلی فروشگاه ثبت نشده است؛ نمی‌توانم تأیید کنم کدام مدل شرط وزن شما را دارد. برای بررسی وزن دقیق مدل موردنظر با پشتیبانی تماس بگیرید.";
  }
  if (/شارژدهی|battery life/u.test(text) || (/(باتری|باطری|battery)/u.test(text) && /ساعت|ظرفیت|عمر|دوام|چقدر|hour|capacity/u.test(text))) {
    return "اطلاعات ظرفیت و مدت شارژدهی باتری در مشخصات فعلی ثبت نشده است؛ نمی‌توانم زمان مشخصی را تأیید کنم یا بگویم چنین مدلی نداریم. برای بررسی باتری مدل موردنظر با پشتیبانی تماس بگیرید.";
  }
  if (/فریم|\bfps\b|بنچمارک|benchmark/u.test(text)) {
    return "برای کالاهای فروشگاه نتیجه آزمون فریم‌ریت ثبت نشده است. از روی نام پردازنده و کارت گرافیک به‌تنهایی نمی‌توانم اجرای همه بازی‌ها با فریم‌ریت مشخص را تضمین کنم. برای بررسی بازی، وضوح تصویر و تنظیمات موردنظر با پشتیبانی تماس بگیرید.";
  }
  return null;
}
