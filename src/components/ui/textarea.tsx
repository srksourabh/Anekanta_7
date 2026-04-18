import { forwardRef } from "react";

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
}

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, id, className = "", ...props }, ref) => {
    return (
      <div className="flex flex-col gap-2">
        {label && (
          <label
            htmlFor={id}
            className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey"
          >
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={id}
          className={[
            "w-full bg-transparent",
            "border-0 border-b border-warm-grey",
            "py-2 px-0",
            "text-charcoal placeholder:text-warm-grey/60",
            "resize-none",
            "transition-colors duration-300",
            "focus:outline-none focus:border-teal",
          ]
            .filter(Boolean)
            .join(" ") + (className ? " " + className : "")}
          {...props}
        />
      </div>
    );
  }
);

Textarea.displayName = "Textarea";

export { Textarea };
export type { TextareaProps };
