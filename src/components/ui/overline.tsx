interface OverlineProps {
  children: React.ReactNode;
  className?: string;
}

function Overline({ children, className = "" }: OverlineProps) {
  return (
    <span
      className={[
        "text-xs font-medium uppercase tracking-[0.2em] text-warm-grey",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </span>
  );
}

export { Overline };
export type { OverlineProps };
