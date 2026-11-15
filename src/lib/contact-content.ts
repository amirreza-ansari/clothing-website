import type { BranchLocation, SiteContent, StoreBranch } from "@/types/site-content";

export function isBranchLocation(value: unknown): value is BranchLocation {
  if (!value || typeof value !== "object") return false;
  const { latitude, longitude } = value as BranchLocation;
  return typeof latitude === "number" && Number.isFinite(latitude) && Math.abs(latitude) <= 90
    && typeof longitude === "number" && Number.isFinite(longitude) && Math.abs(longitude) <= 180;
}

export function branchMapDestination(branch: StoreBranch): string {
  return isBranchLocation(branch.location)
    ? `${branch.location.latitude},${branch.location.longitude}`
    : `ایران ${branch.address}`;
}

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
