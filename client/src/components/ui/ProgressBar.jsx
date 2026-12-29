import React from "react";

export function ProgressBar({ progress = 0, className = "", color = "bg-[var(--brutalist-accent)]" }) {
    return (
        <div className={`w-full bg-gray-200 border-2 border-black h-2 overflow-hidden ${className}`}>
            <div
                className={`h-full border-r-2 border-black ${color} transition-all duration-200`}
                style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
        </div>
    );
}
