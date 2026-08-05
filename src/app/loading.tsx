export default function Loading() {
  return (
    <div
      className="flex min-h-[40vh] items-center justify-center"
      role="status"
      aria-label="Loading"
    >
      <div className="h-1.5 w-24 overflow-hidden bg-taupe dark:bg-white/10">
        <div className="h-full w-1/2 animate-pulse bg-teal" />
      </div>
    </div>
  );
}