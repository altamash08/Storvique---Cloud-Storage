import { XIcon } from "lucide-react";

export function Modal({ isOpen, onClose, title, children, maxWidth = "max-w-md" }) {
    if (!isOpen) return null;

    return (
        <div
            onClick={onClose}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black animate-fade-in"
        >
            <div
                className={`w-full ${maxWidth} bg-white border-4 border-black overflow-hidden flex flex-col max-h-[90vh] animate-slide-up`}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-5 bg-black text-white border-b-4 border-black">
                    <h3 className="text-base font-bold uppercase tracking-wide">{title}</h3>
                    <button onClick={onClose} className="p-2 border-2 bg-white hover:bg-black hover:text-white transition-colors">
                        <XIcon className="size-5" />
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 overflow-y-auto border-b-4 border-black">
                    {children}
                </div>
            </div>
        </div>
    );
}
