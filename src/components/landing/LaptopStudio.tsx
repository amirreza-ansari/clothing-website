"use client";
import { useState, useRef } from "react";
import Link from "next/link";
import { ArrowLeft, Check, SlidersHorizontal, Columns3 } from "lucide-react";
import { matchingLaptops, preferences, specValue, usages, type Laptop, type Preference } from "@/lib/catalog/laptop-fit";
import { formatToman, formatNumber } from "@/lib/format";
import { productPath } from "@/lib/urls";
import ProductImage from "@/components/catalog/ProductImage";

const steps = ["کاربرد", "بودجه", "ترجیحات", "نتیجه"];
const keys = Object.keys(preferences) as Preference[];
export default function LaptopStudio({ items, compare }: { items: Laptop[]; compare: boolean }) {
  const [mode, setMode] = useState(compare ? "compare" : "finder");
  const [step, setStep] = useState(0);
  const [usage, setUsage] = useState<typeof usages[number]>(usages[0]);
  const prices = [...new Set(items.map(item => item.finalPrice))].sort((a,b) => a-b);
  const [budget, setBudget] = useState(prices.at(-1)!);
  const [choices, setChoices] = useState<Partial<Record<Preference, string>>>({});
  const [selected, setSelected] = useState(["", "", ""]);
  const [different, setDifferent] = useState(false);
  const stage = useRef<HTMLHeadingElement>(null);
  const move = (next: number) => { setStep(next); requestAnimationFrame(() => stage.current?.focus()); };
  const matches = matchingLaptops(items, usage, budget, choices);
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
    {mode === "finder" ? <>
      <ol className="studio-steps">{steps.map((label,index) => <li key={label} aria-current={index === step ? "step" : undefined}>{formatNumber(index + 1)}. {label}</li>)}</ol>
      <h2 ref={stage} tabIndex={-1}>{["بیشتر چه کاری با لپ‌تاپ انجام می‌دهید؟","تا چه مبلغی می‌خواهید هزینه کنید؟","چه مشخصاتی برایتان مهم است؟","مدل‌های سازگار با انتخاب شما"][step]}</h2>
      {step === 0 && <div className="studio-options">{usages.map(option => <button key={option.id} aria-pressed={usage.id === option.id} onClick={() => setUsage(option)}>{option.title}</button>)}</div>}
      {step === 1 && <label className="studio-field">سقف بودجه بر اساس قیمت‌های موجود<select value={budget} onChange={event => { setBudget(Number(event.target.value)); setChoices({}); }}>{prices.map(price => <option key={price} value={price}>{formatToman(price)}</option>)}</select></label>}
      {step === 2 && <div className="studio-fields">{keys.map(key => <label className="studio-field" key={key}>{preferences[key]}
        <select value={choices[key] ?? ""} onChange={event => setChoices({...choices, [key]:event.target.value})}><option value="">فرقی ندارد</option>
        {[...new Set(items.filter(item => item.finalPrice <= budget).map(item => specValue(item,key)).filter(Boolean))].sort((a,b) => a.localeCompare(b,"fa",{numeric:true})).map(value => <option key={value} value={value}>{key === "ram" || key === "screenSize" ? formatNumber(Number(value)) : value}</option>)}</select></label>)}</div>}
      {step === 3 && <div>{!matches.length ? <p className="shop-note">مدلی با این کاربرد، بودجه و مشخصات موجود نیست. یکی از ترجیح‌ها یا سقف بودجه را تغییر دهید.</p> :
        <><p className="shop-note">{formatNumber(matches.length)} مدل مطابق با معیارها؛ به ترتیب قیمت</p><div className="studio-results">{matches.map(item => <article key={item.slug}>
          <span className="studio-photo"><ProductImage src={item.image} alt={item.name} sizes="140px" /></span><div><h3>{item.name}</h3><p dir="auto">{[item.specs.cpu, item.specs.gpu, item.specs.storage].filter(Boolean).join(" · ")}</p>
          <p><Check size={15}/>در محدوده بودجه با {formatNumber(item.specs.ram)} گیگابایت رم{usage.graphics && " و گرافیک متناسب با کاربرد انتخابی"}</p>
          <strong>{formatToman(item.finalPrice)}</strong><Link className="shop-text-link" href={productPath(item.slug)}>مشاهده مشخصات و خرید <ArrowLeft size={14}/></Link></div></article>)}</div></>}</div>}
      <div className="studio-nav">{step < 3 && <button className="shop-button" onClick={() => move(step+1)}>{step === 2 ? "نمایش پیشنهادها" : "مرحله بعد"}<ArrowLeft size={16}/></button>}
      {step > 0 && <button onClick={() => move(step-1)}>مرحله قبل</button>}</div>
    </> : <>
      <h2>کدام مدل‌ها را مقایسه می‌کنید؟</h2><p className="shop-note">دو یا سه لپ‌تاپ را انتخاب کنید. خانهٔ خالی یعنی مشخصات ثبت نشده است.</p>
      <div className="studio-fields">{selected.map((slug,index) => <label key={index} className="studio-field">مدل {formatNumber(index+1)}<select aria-label={`مدل ${formatNumber(index+1)}`} value={slug} onChange={event => setSelected(selected.map((old,i) => index === i ? event.target.value : old))}>
        <option value="">انتخاب مدل</option>{items.filter(item => slug === item.slug || !selected.includes(item.slug)).map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label>)}</div>
      {compared.length >= 2 && <><label className="studio-check"><input type="checkbox" checked={different} onChange={event => setDifferent(event.target.checked)} />فقط تفاوت‌ها</label>
      <div tabIndex={0} role="region" aria-label="مقایسه مشخصات مدل‌ها" className="studio-table"><table><caption className="sr-only">مقایسه لپ‌تاپ‌های انتخاب‌شده</caption><thead><tr><th scope="col">مشخصات</th>{compared.map(item => <th scope="col" key={item.slug}><Link href={productPath(item.slug)}>{item.name}</Link></th>)}</tr></thead><tbody>
      {fields.map(([name,read],index) => {const values = compared.map(read);const diff = new Set(values).size > 1;
      return (!different || diff) && <tr key={index} data-different={diff}><th scope="row">{name}</th>{values.map((value,i) => <td key={i}><bdi>{value || "—"}</bdi></td>)}</tr>;})}</tbody></table></div></>}
    </>}
  </section>;
}
