interface SkeletonProps {
  className?: string;
}

function Skeleton({ className = "" }: SkeletonProps) {
  return (
    <div
      className={[
        "animate-pulse bg-taupe",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    />
  );
}

export { Skeleton };
export type { SkeletonProps };
