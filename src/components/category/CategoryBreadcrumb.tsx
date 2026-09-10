import Link from "next/link";
import { ChevronLeft, Home } from "lucide-react";

interface BreadcrumbItem {
  name: string;
  slug: string;
}

interface CategoryBreadcrumbProps {
  ancestors: BreadcrumbItem[];
  currentName: string;
}

export default function CategoryBreadcrumb({
  ancestors,
  currentName,
}: CategoryBreadcrumbProps) {
  return (
    <nav aria-label="مسیر دسته‌بندی" className="flex items-center gap-2 overflow-x-auto text-sm">
      <Link
        href="/"
        className="flex shrink-0 items-center gap-1.5 font-medium text-muted-foreground transition-colors hover:text-primary"
      >
        <Home className="size-4" />
        خانه
      </Link>

      {ancestors.map((ancestor) => (
        <span key={ancestor.slug} className="flex shrink-0 items-center gap-2">
          <ChevronLeft className="size-4 text-muted-foreground/60" />
          <Link
            href={`/category/${ancestor.slug}`}
            className="font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            {ancestor.name}
          </Link>
        </span>
      ))}

      <span className="flex shrink-0 items-center gap-2">
        <ChevronLeft className="size-4 text-muted-foreground/60" />
        <span className="font-bold text-foreground">{currentName}</span>
      </span>
    </nav>
  );
}
