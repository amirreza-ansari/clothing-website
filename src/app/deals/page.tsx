import { redirect } from "next/navigation";
export default function DealsPage() { redirect("/products?section=deals&sort=discount"); }
