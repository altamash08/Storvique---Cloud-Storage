import { useState, useRef, useEffect } from "react";
import { FolderOpenIcon } from "lucide-react";

export function EmptyState({
    title = "No items found",
    description = "Drag & drop files here or click New to get started.",
    icon: Icon = FolderOpenIcon,
    action,
}) {
    return (
        <div className="flex flex-col items-center justify-center py-20 px-4 text-center border-2 border-black bg-white">
            <div className="size-16 bg-gray-100 border-2 border-black flex items-center justify-center mb-6 text-black">
                <Icon className="size-8" />
            </div>
            <h3 className="text-base font-bold uppercase tracking-wide mb-3">{title}</h3>
            <p className="text-sm text-gray-600 max-w-sm mb-8 font-medium">{description}</p>
            {action && <div>{action}</div>}
        </div>
    );
}

export function Dropdown({ trigger, children, align = "right", className = "" }) {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const alignStyle = align === "right" ? "right-0" : "left-0";

    return (
        <div className="relative inline-block text-left" ref={dropdownRef}>
            <div onClick={() => setIsOpen(!isOpen)}>{trigger}</div>

            {isOpen && (
                <div
                    className={`absolute ${alignStyle} mt-2 w-56 border-2 bg-white border-black py-1.5 z-50 animate-fade-in ${className}`}
                    onClick={() => setIsOpen(false)}
                >
                    {children}
                </div>
            )}
        </div>
    );
}

export function DropdownItem({ children, icon: Icon, onClick, danger = false, disabled = false }) {
    return (
        <button
            type="button"
            disabled={disabled}
            onClick={onClick}
            className={`w-full text-left px-4 py-2.5 text-sm flex items-center gap-2.5 transition border-b border-black last:border-0 ${
                danger ? "bg-red-600 text-white hover:bg-red-500" : "hover:bg-black hover:text-white"
            } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
        >
            {Icon && <Icon className="size-4 shrink-0" />}
            <span className="font-bold uppercase tracking-wide">{children}</span>
        </button>
    );
}
