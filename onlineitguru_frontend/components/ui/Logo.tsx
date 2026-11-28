import React from "react";
import Image from "next/image";

interface LogoProps {
  className?: string;
}

export default function Logo({ className = "h-10 w-14" }: LogoProps) {
  return (
    <div className="flex items-center select-none">
      <Image
        src="/New.png"
        alt="OnlineITGuru Logo"
        width={180}
        height={50}
        priority={true}
        className={`object-contain transition-transform duration-300 group-hover:scale-105 ${className}`}
      />
    </div>
  );
}
