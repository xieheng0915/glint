import { AlertCircle, Loader2 } from 'lucide-react';

export function LoadingState({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex min-h-48 items-center justify-center rounded-[8px] border border-dashed border-[#d9cdec] bg-white/55 text-sm text-[#777184]">
      <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
      {label}
    </div>
  );
}

export function EmptyState({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <div className="rounded-[8px] border border-dashed border-[#d9cdec] bg-white/60 p-10 text-center">
      <p className="text-base font-semibold text-[#2f2938]">{title}</p>
      <p className="mt-2 text-sm text-[#777184]">{message}</p>
    </div>
  );
}

export function ErrorState({
  title = 'Unable to load this view',
  message,
}: {
  title?: string;
  message: string;
}) {
  return (
    <div className="rounded-[8px] border border-[#efd4dc] bg-[#fff7f8] p-6 text-sm text-[#7e4a5d]">
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div>
          <p className="font-semibold">{title}</p>
          <p className="mt-1 text-[#8f6574]">{message}</p>
        </div>
      </div>
    </div>
  );
}
