interface WorkShiftLogoProps {
  className?: string;
  size?: "sm" | "md";
  showText?: boolean;
  inverse?: boolean;
}

export function WorkShiftLogo({
  className = "",
  size = "md",
  showText = true,
  inverse = false,
}: WorkShiftLogoProps) {
  const sizeClass =
    size === "sm"
      ? "h-8 w-8 text-xl rounded-lg"
      : "h-10 w-10 text-2xl rounded-xl";

  const textClass = size === "sm" ? "text-xl" : "text-2xl";

  return (
    <div
      className={`inline-flex items-center gap-2 ${className}`}
      aria-label="WorkShift"
    >
      <span
        className={`inline-flex shrink-0 items-center justify-center ${sizeClass}`}
      >
        <svg viewBox="0 0 40 40" className="h-full w-full" aria-hidden="true">
          <rect width="40" height="40" rx="9" fill="#F3C644" />
          <path
            d="m8 12 5 16 7-11 7 11 5-16"
            fill="none"
            stroke="#242421"
            strokeWidth="4"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
        </svg>
      </span>

      {showText && (
        <span
          className={`font-extrabold tracking-[-0.055em] ${inverse ? "text-white" : "text-[#242421]"} ${textClass}`}
        >
          workshift<span className="text-[#D3AA2D]">.</span>
        </span>
      )}
    </div>
  );
}
