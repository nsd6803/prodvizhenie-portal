import { AlertCircle, RefreshCw, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function PageSkeleton() {
  return (
    <div className="space-y-6" data-testid="loading-state">
      <div className="figma-card p-7">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="h-9 w-9 rounded-full" />
              <Skeleton className="h-3 w-14" />
              <Skeleton className="h-4 w-24" />
            </div>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_364px] gap-6">
        <div className="figma-card p-7 space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-full max-w-lg" />
          <Skeleton className="h-16 w-full rounded-lg" />
          <Skeleton className="h-16 w-full rounded-lg" />
          <Skeleton className="h-12 w-full rounded-lg" />
        </div>
        <div className="figma-card p-7 space-y-4">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-14 w-full rounded-lg" />
          <Skeleton className="h-14 w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="figma-card p-6 space-y-3" data-testid="loading-state">
      <Skeleton className="h-10 w-64 rounded-lg" />
      <div className="space-y-2 pt-2">
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full rounded-lg" />
        ))}
      </div>
    </div>
  );
}

export function ErrorState({
  title = "Не удалось загрузить данные",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="figma-card p-7" data-testid="error-state">
      <Alert variant="destructive" className="border-red-200 bg-red-50/70 text-[#e7000b]">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle className="font-semibold">{title}</AlertTitle>
        <AlertDescription className="mt-1 text-sm text-red-700">
          {message}
        </AlertDescription>
      </Alert>
      {onRetry && (
        <div className="mt-4">
          <Button onClick={onRetry} className="bg-[#155dfc] hover:bg-[#104bd4] text-white rounded-lg">
            <RefreshCw className="w-4 h-4 mr-2" />
            Повторить запрос
          </Button>
        </div>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <div
      className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-2xl border border-dashed border-zinc-200 bg-white/70"
      data-testid="empty-state"
    >
      <div className="size-12 rounded-full bg-[#f1f1f4] flex items-center justify-center text-[#aaabb9] mb-3">
        {icon ?? <Inbox className="size-6" />}
      </div>
      <h3 className="text-base font-semibold text-black">{title}</h3>
      <p className="text-sm text-[#737373] mt-1 max-w-md">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
