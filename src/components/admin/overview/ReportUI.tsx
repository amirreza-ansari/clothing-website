import { Inbox, TrendingDown, TrendingUp, Minus } from "lucide-react";
import { formatNumber } from "@/lib/format";
import ProductImage from "@/components/catalog/ProductImage";

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="ov-empty"><Inbox size={21} aria-hidden="true"/><p>{children}</p></div>;
}
export function Delta({ value, label }: { value: number | null; label: string }) {
  if (value === null) return null;
  const Icon = value === 0 ? Minus : value > 0 ? TrendingUp : TrendingDown;
  const text = value === 0 ? "بدون تغییر" : (value > 0 ? "رشد" : "افت") + " " + formatNumber(Math.abs(value)) + "٪";
  return <span className={"ov-delta " + (value < 0 ? "down" : value > 0 ? "up" : "")} title={text + " " + label} aria-label={text + " " + label}><Icon size={13}/>{value === 0 ? "بدون تغییر" : formatNumber(Math.abs(value)) + "٪"}</span>;
}
export function Thumbnail({ image, name }: { image?: string; name: string }) {
  return <span className="ov-thumb"><ProductImage src={image} alt={name} sizes="42px" compact /></span>;
}
export function pathFor(points: number[], width: number, height: number, max: number) {
  const coords = points.map((value, index) => [points.length === 1 ? width / 2 : index * width / (points.length - 1), height - height * value / max]);
  return coords.reduce((path, [x, y], index) => {
    if (!index) return `M ${x},${y}`;
    const [prevX, prevY] = coords[index - 1];
    const mid = (x + prevX) / 2;
    return path + ` C ${mid},${prevY} ${mid},${y} ${x},${y}`;
  }, "");
}
