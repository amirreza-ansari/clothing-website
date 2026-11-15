import type { SiteContent, StoreBranch } from "@/types/site-content";

export const defaultBranches: StoreBranch[] = [
  { id: "lamerd", name: "شعبه اول", province: "فارس", city: "لامرد", address: "استان فارس شهرستان لامرد میدان امام خمینی فروشگاه شهر لپتاپ", phone: "07152739175" },
  { id: "asalouyeh", name: "شعبه دوم", province: "بوشهر", city: "عسلویه", address: "استان بوشهر شهرستان عسلویه ابتدای بلوار دولت فروشگاه شهر لپتاپ", phone: "09170037770" },
  { id: "dehshikh", name: "شعبه سوم", province: "فارس", city: "دهشیخ", address: "استان فارس منطقه تجاری دهشیخ فروشگاه شهر لپتاپ", phone: "09194779006" },
];

export function normalizeBranchPhone(value: string): string {
  return value.replace(/[۰-۹]/g, digit => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, digit => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[\s()-]/g, "");
}

export function persianPhone(value: string): string {
  return value.replace(/\d/g, digit => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
}

/** Upgrade older saved content without overwriting edited or removed branches. */
export function withContactContent(content: SiteContent): SiteContent {
  return {
    ...content,
    branches: content.branches ?? defaultBranches.map(branch => ({ ...branch })),
    navigation: content.navigation.map(link =>
      /^\/support\/?(?:[?#].*)?$/.test(link.href) && link.label === "پشتیبانی"
        ? { ...link, label: "تماس با ما" } : link),
  };
}
