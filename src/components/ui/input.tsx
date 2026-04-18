import { forwardRef } from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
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
        <input
          ref={ref}
          id={id}
          className={[
            "w-full bg-transparent",
            "border-0 border-b border-warm-grey",
            "py-2 px-0",
            "text-charcoal placeholder:text-warm-grey/60",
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

Input.displayName = "Input";

export { Input };
export type { InputProps };
