export function LoadingSpinner({ label = 'Yuklanmoqda...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-center">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-orange-500/25 border-t-orange-500" />
      <p className="mt-3 text-xs app-text-muted">{label}</p>
    </div>
  );
}
