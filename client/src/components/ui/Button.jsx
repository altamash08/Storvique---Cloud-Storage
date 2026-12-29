import { Spinner } from "./Spinner";

export function Button({
    children,
    variant = "primary", // primary | secondary | ghost | danger
    size = "md", // sm | md
    isLoading = false,
    disabled = false,
    className = "",
    type = "button",
    onClick,
    icon: Icon,
    ...props
}) {
    const baseStyle =
        "inline-flex items-center justify-center font-bold uppercase tracking-wide transition-all select-none";

    const variants = {
        primary: "bg-[var(--brutalist-accent)] hover:bg-[#166534] text-white border-2 border-black focus:ring-4 focus:ring-green-400",
        secondary: "bg-gray-100 hover:bg-gray-200 text-black border-2 border-black focus:ring-4 focus:ring-gray-300",
        ghost: "bg-transparent hover:bg-black hover:text-white border-2 border-black focus:ring-4 focus:ring-gray-200",
        danger: "bg-black hover:bg-gray-800 text-white border-2 border-black focus:ring-4 focus:ring-gray-600",
    };

    const sizes = {
        sm: "px-3 py-1.5 text-xs gap-1.5",
        md: "px-4 py-2.5 text-sm gap-2",
    };

    return (
        <button
            type={type}
            disabled={disabled || isLoading}
            onClick={onClick}
            className={`${baseStyle} ${variants[variant]} ${sizes[size]} ${className}`}
            {...props}
        >
            {isLoading ? <Spinner size="sm" className="text-current" /> : Icon ? <Icon className="size-4 shrink-0" /> : null}
            {children}
        </button>
    );
}
