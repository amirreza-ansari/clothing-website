import { LoadingStatus, Skeleton } from "@/components/feedback/Loading";
export default function Loading() {
  return <div aria-busy="true" className="space-y-5"><LoadingStatus label="در حال دریافت اطلاعات حساب" /><Skeleton className="h-24 w-full" /><Skeleton className="h-56 w-full" /></div>;
}
