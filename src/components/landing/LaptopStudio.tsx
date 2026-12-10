"use client";
import { useState, useRef } from "react";
import Link from "next/link";
import { SlidersHorizontal, Columns3 } from "lucide-react";
import type { Laptop } from "@/lib/catalog/laptop-fit";
import LaptopAdvisor from "./LaptopAdvisor";
import { formatToman, formatNumber } from "@/lib/format";
import { productPath } from "@/lib/urls";

export default function LaptopStudio({ items, compare }: { items: Laptop[]; compare: boolean }) {
  const [mode, setMode] = useState(compare ? "compare" : "finder");
  const [selected, setSelected] = useState(["", "", ""]);
  const [different, setDifferent] = useState(false);
  const compareTitle = useRef<HTMLHeadingElement>(null);
  const showComparison = () => {
    setMode("compare");
    requestAnimationFrame(() => compareTitle.current?.focus());
  };
  function toggleModel(slug: string) {
    setSelected(current => {
      if (current.includes(slug)) return current.map(old => old === slug ? "" : old);
      const free = current.indexOf("");
      return current.map((old, slot) => slot === free ? slug : old);
    });
  }
  const compared = selected.flatMap(slug => items.filter(item => item.slug === slug));
  const attrs = [...new Set(compared.flatMap(item => item.specs.attributes?.map(attr => attr.label) ?? []))];
  const fields: [string, (item: Laptop) => string][] = [
    ["برند", item => item.brand], ["پردازنده", item => item.specs.cpu], ["رم", item => item.specs.ram ? formatNumber(item.specs.ram) + " گیگابایت" : ""],
    ["حافظه", item => item.specs.storage], ["گرافیک", item => item.specs.gpu], ["نمایشگر", item => item.specs.screenSize ? formatNumber(item.specs.screenSize) + " اینچ" : ""],
    ["قیمت", item => formatToman(item.finalPrice)], ["گارانتی", item => item.warranty],
    ...attrs.map(label => [label, (item: Laptop) => item.specs.attributes?.find(attr => attr.label === label)?.value ?? ""] as [string, (item: Laptop) => string]),
  ];
  return <section className="shop-panel studio">
    <div className="studio-modes">{[["finder","راهنمای انتخاب"],["compare","مقایسه لپ‌تاپ‌ها"]].map(([id,label]) => <button type="button" key={id} aria-pressed={mode === id} onClick={() => setMode(id)}>{id === "finder" ? <SlidersHorizontal size={17}/> : <Columns3 size={17}/>}{label}</button>)}</div>
    <div hidden={mode !== "finder"}><LaptopAdvisor items={items} selected={selected} toggleModel={toggleModel} showComparison={showComparison} /></div>
    {mode === "compare" && <>
      <h2 ref={compareTitle} tabIndex={-1}>کدام مدل‌ها را مقایسه می‌کنید؟</h2><p className="shop-note">دو یا سه لپ‌تاپ را انتخاب کنید. خانهٔ خالی یعنی مشخصات ثبت نشده است.</p>
      <div className="studio-fields">{selected.map((slug,index) => <label key={index} className="studio-field">مدل {formatNumber(index+1)}<select aria-label={`مدل ${formatNumber(index+1)}`} value={slug} onChange={event => setSelected(selected.map((old,i) => index === i ? event.target.value : old))}>
        <option value="">انتخاب مدل</option>{items.filter(item => slug === item.slug || !selected.includes(item.slug)).map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label>)}</div>
      {compared.length >= 2 && <><label className="studio-check"><input type="checkbox" checked={different} onChange={event => setDifferent(event.target.checked)} />فقط تفاوت‌ها</label>
      <div tabIndex={0} role="region" aria-label="مقایسه مشخصات مدل‌ها" className="studio-table"><table><caption className="sr-only">مقایسه لپ‌تاپ‌های انتخاب‌شده</caption><thead><tr><th scope="col">مشخصات</th>{compared.map(item => <th scope="col" key={item.slug}><Link href={productPath(item.slug)}>{item.name}</Link></th>)}</tr></thead><tbody>
      {fields.map(([name,read],index) => {const values = compared.map(read);const diff = new Set(values).size > 1;
      return (!different || diff) && <tr key={index} data-different={diff}><th scope="row">{name}</th>{values.map((value,i) => <td key={i}><bdi>{value || "—"}</bdi></td>)}</tr>;})}</tbody></table></div></>}
    </>}
  </section>;
}
