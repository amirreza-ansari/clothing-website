import { cn } from "@/lib/utils";
import type { SpecItem } from "@/types/product-detail";

interface SpecsTableProps {
  specs: SpecItem[];
}

export default function SpecsTable({ specs }: SpecsTableProps) {
  return (
    <section id="specs" className="mt-10 scroll-mt-48">
      <h2 className="mb-4 text-xl font-black text-foreground">جدول مشخصات فنی</h2>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <table className="w-full table-fixed border-collapse text-sm">
          <tbody>
            {specs.map((spec, index) => {
              const isLast = index === specs.length - 1;

              return (
                <tr key={spec.label} className={cn(index % 2 === 1 && "bg-muted/60")}>
                  <th className="w-[34%] border-b border-border px-4 py-3.5 text-right align-top text-sm font-extrabold text-foreground sm:w-[30%]">
                    {spec.label}
                  </th>
                  <td
                    className={cn(
                      "border-b border-border px-4 py-3.5 break-words text-left text-sm leading-7 text-muted-foreground",
                      isLast && "border-b-0",
                    )}
                    dir="ltr"
                  >
                    {spec.value}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
