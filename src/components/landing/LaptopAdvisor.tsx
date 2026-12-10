import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Columns3 } from "lucide-react";
import ProductImage from "@/components/catalog/ProductImage";
import { parseBudget, priorities, priorityOptions, rankLaptops, type Priority } from "@/lib/catalog/laptop-advisor";
import { facetLabel, findLaptops, indexLaptops, usages, type FinderFilters, type Laptop } from "@/lib/catalog/laptop-fit";
import { formatNumber, formatToman } from "@/lib/format";
import { productPath } from "@/lib/urls";

const steps = ["کاربرد", "بودجه و اولویت", "پیشنهادها"];
const headings = ["بیشتر چه کاری با لپ‌تاپ انجام می‌دهید؟", "چقدر می‌خواهید هزینه کنید؟", "پیشنهادهای شما"];

interface Props {
  items: Laptop[];
  selected: string[];
  toggleModel: (slug: string) => void;
  showComparison: () => void;
}

export default function LaptopAdvisor({ items, selected, toggleModel, showComparison }: Props) {
  const [step, setStep] = useState(0);
  const [filters, setFilters] = useState<FinderFilters>({});
  const [budget, setBudget] = useState("");
  const [priority, setPriority] = useState<Priority>();
  const [showAll, setShowAll] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const index = useMemo(() => indexLaptops(items), [items]);
  const max = parseBudget(budget);
  const result = useMemo(() => findLaptops(index, { ...filters, max: max ?? undefined }), [index, filters, max]);
  const { matches, minimums, facets, availableUses, suggestion } = result;
  const ranked = useMemo(() => step === 2 ? rankLaptops(matches, priority) : [], [matches, priority, step]);
  const usage = usages.find(option => option.id === filters.usage);
  const selectedCount = selected.filter(Boolean).length;
  const hasAnswers = !!(usage || budget || priority || filters.min || Object.values(filters.choices ?? {}).some(Boolean));
  const move = (next: number) => {
    setStep(next);
    setShowAll(false);
    requestAnimationFrame(() => title.current?.focus());
  };
  const chooseUsage = (next: FinderFilters["usage"]) => {
    setFilters({ ...filters, usage: next });
    if (priority && !priorityOptions(next).includes(priority)) setPriority(undefined);
  };
  const chooseSpec = (key: string, value: string) => setFilters({ ...filters, choices: { ...filters.choices, [key]: value } });
  const applySuggestion = () => {
    if (suggestion?.kind === "budget") setBudget(formatNumber(suggestion.max));
    if (suggestion?.kind === "remove") chooseSpec(suggestion.key, "");
    move(2);
  };
  const minOptions = filters.min && !minimums.includes(filters.min) ? [...minimums, filters.min].sort((a,b) => a-b) : minimums;
  const reset = () => { setFilters({}); setBudget(""); setPriority(undefined); move(0); };

  return <>
    <ol className="studio-steps">{steps.map((label, position) =>
      <li key={label} aria-current={position === step ? "step" : undefined}>{formatNumber(position + 1)}. {label}</li>)}</ol>
    <h2 ref={title} tabIndex={-1}>{headings[step]}</h2>
    {step === 0 && <div className="studio-options">
      <button aria-pressed={!usage} onClick={() => chooseUsage(undefined)}>همهٔ کاربردها</button>
      {usages.filter(option => availableUses.has(option.id) || option.id === filters.usage).map(option =>
        <button key={option.id} aria-pressed={filters.usage === option.id} onClick={() => chooseUsage(option.id)}>{option.title}</button>)}
    </div>}
    {step === 1 && <>
      <label className="studio-field studio-budget">سقف بودجه (تومان)
        <input type="text" inputMode="numeric" dir="ltr" placeholder="مثلاً ۴۰٬۰۰۰٬۰۰۰" value={budget}
          aria-invalid={max === null} aria-describedby="finder-budget-hint" onChange={event => setBudget(event.target.value)}
          onBlur={() => { if (typeof max === "number") setBudget(formatNumber(max)); }} />
      </label>
      <p className="shop-note" id="finder-budget-hint">{max === null ? "مبلغ را با عدد صحیح و بیشتر از صفر وارد کنید." : "اگر سقف مشخصی ندارید، این قسمت را خالی بگذارید."}</p>
      <fieldset className="studio-priority"><legend>بین مدل‌های سازگار، کدام ویژگی برایتان مهم‌تر است؟</legend>
        <div className="studio-options">
          <button aria-pressed={!priority} onClick={() => setPriority(undefined)}>فرقی ندارد</button>
          {priorityOptions(filters.usage).map(option => <button key={option} aria-pressed={priority === option}
            onClick={() => setPriority(option)}>{priorities[option]}</button>)}
        </div>
      </fieldset>
      <details className="studio-advanced"><summary>فیلترهای بیشتر</summary>
        <div className="studio-fields">
          <label className="studio-field">حداقل قیمت
            <select value={filters.min ?? ""} onChange={event => setFilters({ ...filters, min: Number(event.target.value) || undefined })}>
              <option value="">بدون محدودیت</option>
              {minOptions.map(price => <option key={price} value={price}>{formatToman(price)}</option>)}
            </select>
          </label>
          {facets.map(({ key, label, options }) => {
            const current = filters.choices?.[key] ?? "";
            const display = (value: string) => key === "ram" || key === "screenSize" ? formatNumber(Number(value)) : value;
            return <label className="studio-field" key={key}>{label}
              <select value={current} onChange={event => chooseSpec(key, event.target.value)}>
                <option value="">فرقی ندارد</option>
                {current && !options.some(([value]) => value === current) && <option value={current}>{display(current)} (۰ مدل)</option>}
                {options.map(([value, count]) => <option key={value} value={value}>{display(value)} ({formatNumber(count)} مدل)</option>)}
              </select>
            </label>;
          })}
        </div>
      </details>
    </>}
    {max !== null && <p className="shop-note" role="status">{formatNumber(matches.length)} مدل مطابق با انتخاب شما
      {step === 2 && matches.length > 0 && `؛ اولویت: ${priorities[priority ?? "price"]}`}</p>}
    {step === 2 && <>
      <p className="studio-summary">{[usage?.title ?? "همهٔ کاربردها", max ? `تا ${formatToman(max)}` : "بدون سقف بودجه"].join(" · ")}</p>
      {!ranked.length && <div className="studio-recovery"><h3>مدلی با همهٔ این شرایط پیدا نشد</h3>
        {suggestion ? <>
          <p>{suggestion.kind === "budget"
            ? `با افزایش سقف بودجه به ${formatToman(suggestion.max)} (${formatToman(suggestion.extra)} بیشتر)، ${formatNumber(suggestion.count)} مدل پیدا می‌شود.`
            : `با برداشتن فیلتر «${facetLabel(suggestion.key)}: ${filters.choices?.[suggestion.key]}»، ${formatNumber(suggestion.count)} مدل با همین بودجه پیدا می‌شود.`}</p>
          <button className="shop-text-link" onClick={applySuggestion}>اعمال این تغییر <ArrowLeft size={15}/></button>
        </> : <p>برای دیدن مدل‌های دیگر، به مرحلهٔ قبل برگردید و انتخاب‌هایتان را ویرایش کنید.</p>}
      </div>}
      <div className="studio-results">{(showAll ? ranked : ranked.slice(0, 3)).map(({ item, reason }) =>
        <article key={item.slug}>
          <span className="studio-photo"><ProductImage src={item.image} alt={item.name} sizes="140px"/></span>
          <div><h3>{item.name}</h3><p className="studio-reason">{reason}</p>
            <p dir="auto">{[item.specs.cpu, item.specs.gpu, item.specs.storage].filter(Boolean).join(" · ")}</p>
            <strong>{formatToman(item.finalPrice)}</strong>
            <div className="studio-card-actions"><Link className="shop-text-link" href={productPath(item.slug)}>مشاهده مشخصات و خرید <ArrowLeft size={14}/></Link>
              <button aria-pressed={selected.includes(item.slug)} disabled={selectedCount === 3 && !selected.includes(item.slug)}
                onClick={() => toggleModel(item.slug)}>{selected.includes(item.slug) ? "حذف از مقایسه" : "افزودن به مقایسه"}</button></div>
          </div>
        </article>)}</div>
      {ranked.length > 3 && <button className="shop-text-link" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
        {showAll ? "نمایش سه پیشنهاد اول" : `نمایش ${formatNumber(ranked.length - 3)} مدل دیگر`}</button>}
      {selectedCount > 0 && <div className="studio-shortlist"><span role="status">{formatNumber(selectedCount)} از ۳ مدل برای مقایسه انتخاب شده است.</span>
        <button className="shop-text-link" disabled={selectedCount < 2} onClick={showComparison}><Columns3 size={16}/>مقایسه مدل‌های انتخاب‌شده</button></div>}
    </>}
    <div className="studio-nav">
      {step < 2 && <button className="shop-button" disabled={step === 1 && max === null} onClick={() => move(step+1)}>
        {step === 1 ? "نمایش پیشنهادها" : "مرحله بعد"}<ArrowLeft size={16}/></button>}
      {step > 0 && <button onClick={() => move(step-1)}>مرحله قبل</button>}
      {hasAnswers && <button onClick={reset}>پاک کردن همه انتخاب‌ها</button>}
    </div>
  </>;
}
