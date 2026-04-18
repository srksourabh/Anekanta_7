interface SutradharBlockProps {
  sutradharName: string;
  content: string;
  label?: string;
}

export function SutradharBlock({
  sutradharName,
  content,
  label = "Sutradhar's Note",
}: SutradharBlockProps) {
  return (
    <div className="w-full px-8 py-10 mb-12" style={{ backgroundColor: "rgba(235, 229, 222, 0.30)" }}>
      <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-4">
        {label}
      </span>

      <div className="prose max-w-none">
        <p className="text-base text-charcoal leading-relaxed font-sans">{content}</p>
      </div>

      <p className="text-sm text-warm-grey mt-6">— {sutradharName}</p>
    </div>
  );
}
