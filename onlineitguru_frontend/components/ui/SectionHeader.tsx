import React from "react";

interface SectionHeaderProps {
  badge?: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  align?: "left" | "center" | "right";
  className?: string;
}

export default function SectionHeader({
  badge,
  title,
  subtitle,
  align = "center",
  className = "",
}: SectionHeaderProps) {
  return (
    <div
      className={`mb-12 ${align === "center" ? "text-center" : align === "right" ? "text-right" : "text-left"
        } ${className}`}
    >
      {badge && (
        <span className="inline-block px-6 py-2 mb-6 text-sm font-semibold text-purple-400 bg-purple-500/10 border border-purple-500/30 rounded-full shadow-lg">
          {badge}
        </span>
      )}
      <h2 className="text-3xl md:text-5xl font-bold text-white mb-6 font-inter tracking-tight leading-[1.1]">
        {title}
      </h2>
      {subtitle && (
        <p className={`text-slate-400 text-lg max-w-2xl font-inter ${align === "center" ? "mx-auto" : ""}`}>
          {subtitle}
        </p>
      )}
    </div>
  );
}
