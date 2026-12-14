import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function ProfileLoading() {
  return (
    <div className="mx-auto grid w-full max-w-4xl gap-6 px-4 py-10 sm:px-6 sm:py-14" aria-busy="true">
      <div className="flex items-center gap-5">
        <Skeleton className="size-[72px] rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-8 w-48 rounded-full" />
          <Skeleton className="h-4 w-40 rounded-full" />
        </div>
      </div>
      <Card className="h-36 py-0">
        <Skeleton className="m-6 h-12 w-32 rounded-lg" />
      </Card>
      <Card className="h-56 gap-4 px-6">
        <Skeleton className="h-5 w-32 rounded-full" />
        <Skeleton className="h-28 w-full rounded-lg" />
      </Card>
    </div>
  );
}
