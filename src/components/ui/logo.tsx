import Image from "next/image";

type LogoVariant = "full" | "icon" | "wordmark";

interface LogoProps {
  variant?: LogoVariant;
  size?: number;
  className?: string;
}

/**
 * Anekanta logo — enso circle with wordmark.
 *
 * Variants:
 * - "full"     — enso circle + "Anekanta" text side by side (navbar, footer)
 * - "icon"     — enso circle only (favicon-size, mobile header)
 * - "wordmark" — enso circle above "Anekanta" text (hero, login, centered uses)
 */
export function Logo({ variant = "full", size = 32, className = "" }: LogoProps) {
  if (variant === "icon") {
    return (
      <Image
        src="/logo.png"
        alt="Anekanta"
        width={size}
        height={size}
        className={`object-contain ${className}`}
        priority
      />
    );
  }

  if (variant === "wordmark") {
    return (
      <div className={`flex flex-col items-center gap-2 ${className}`}>
        <Image
          src="/logo.png"
          alt=""
          width={size}
          height={size}
          className="object-contain"
          priority
        />
        <span
          className="font-serif text-2xl font-semibold text-charcoal"
          style={{ letterSpacing: "0.02em" }}
        >
          Anekanta
        </span>
      </div>
    );
  }

  // variant === "full" — horizontal: icon + text
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <Image
        src="/logo.png"
        alt=""
        width={size}
        height={size}
        className="object-contain"
        priority
      />
      <span className="font-serif text-xl font-semibold text-charcoal">
        Anekanta
      </span>
    </div>
  );
}
