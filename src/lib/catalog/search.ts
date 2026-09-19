/** Bounded literal matching, tolerant of Persian/Arabic keyboard variants. */
export function productSearchConditions(query: string) {
  const terms = query.slice(0, 120).normalize("NFKC")
    .replace(/[يى]/g, "ی").replace(/ك/g, "ک")
    .replace(/[\u064b-\u065f\u0670\u0640]/g, "")
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .split(/[\s\u200c]+/).filter(Boolean).slice(0, 8);
  return terms.map((term) => {
    const pattern = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      .replace(/ی/g, "[یيى]").replace(/ک/g, "[کك]")
      .replace(/[0-9]/g, (digit) => `[${digit}${"۰۱۲۳۴۵۶۷۸۹"[Number(digit)]}${"٠١٢٣٤٥٦٧٨٩"[Number(digit)]}]`);
    const regex = new RegExp(pattern, "i");
    return { $or: [{ name: regex }, { brand: regex }, { slug: regex }] };
  });
}
