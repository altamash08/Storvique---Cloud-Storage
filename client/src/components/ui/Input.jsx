import React, { useState } from 'react';
import { EyeIcon, EyeOffIcon } from 'lucide-react';

export function Input({ label, error, icon: Icon, className = "", type = "text", required = false, ...props }) {
    const [showPassword, setShowPassword] = useState(false);
    const isPassword = type === "password";
    const inputType = isPassword ? (showPassword ? "text" : "password") : type;

    return (
        <div className="w-full">
            {label && (
                <label className="block text-xs font-bold uppercase tracking-wide mb-3">
                    {label} {required && <span className="text-[var(--brutalist-accent)] ml-1">★</span>}
                </label>
            )}
            <div className="relative">
                {Icon && (
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-black">
                        <Icon className="h-4 w-4" />
                    </div>
                )}
                <input
                    type={inputType}
                    className={`w-full border-2 bg-white border-black ${error ? "border-red-600 focus:border-red-600" : "focus:border-[var(--brutalist-accent)] focus:shadow-[4px_4px_0_black]"} text-black placeholder-gray-400 text-sm font-medium uppercase tracking-wide py-3 transition-all outline-none ${Icon ? "pl-10" : "pl-4"} ${isPassword ? "pr-10" : "pr-4"}`}
                    {...props}
                />
                {isPassword && (
                    <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-black hover:text-[var(--brutalist-accent)] transition-colors focus:outline-none"
                    >
                        {showPassword ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
                    </button>
                )}
            </div>
            {error && <p className="mt-3 text-xs font-bold uppercase tracking-wide text-red-600">{error}</p>}
        </div>
    );
}
