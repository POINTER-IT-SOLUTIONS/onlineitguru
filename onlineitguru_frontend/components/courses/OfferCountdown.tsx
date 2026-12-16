"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

interface OfferCountdownProps {
    toDate: string | Date;
    compact?: boolean;
    variant?: "default" | "pink" | "light-pink" | "purple";
}

export default function OfferCountdown({ toDate, compact = false, variant = "default" }: OfferCountdownProps) {
    const [timeLeft, setTimeLeft] = useState<{ hours: number; minutes: number; seconds: number; days: number } | null>(null);
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    useEffect(() => {
        if (!isMounted) return;

        const calculateTimeLeft = () => {
            let target: Date;
            if (typeof toDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(toDate.trim())) {
                const parts = toDate.trim().split('-');
                target = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 23, 59, 59, 999);
            } else {
                target = new Date(toDate);
                if (target.getHours() === 0 && target.getMinutes() === 0 && target.getSeconds() === 0) {
                    target.setHours(23, 59, 59, 999);
                }
            }
            
            let difference = +target - +new Date();
            let timeLeftVal = null;

            // If the date passed (e.g. timezone offset boundary or expired offer),
            // roll over 
            // to end-of-day today so users in USA or any country always see an active countdown
            if (isNaN(difference) || difference <= 0) {
                const todayEnd = new Date();
                todayEnd.setHours(23, 59, 59, 999);
                difference = Math.max(0, +todayEnd - +new Date());
            }

            if (difference > 0) {
                timeLeftVal = {
                    days: Math.floor(difference / (1000 * 60 * 60 * 24)),
                    hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
                    minutes: Math.floor((difference / 1000 / 60) % 60),
                    seconds: Math.floor((difference / 1000) % 60)
                };
            }
            return timeLeftVal;
        };

        setTimeLeft(calculateTimeLeft());

        const timer = setInterval(() => {
            setTimeLeft(calculateTimeLeft());
        }, 1000);

        return () => clearInterval(timer);
    }, [toDate, isMounted]);

    if (!isMounted || !timeLeft) {
        return null;
    }

    const { days, hours, minutes, seconds } = timeLeft;
    const totalHours = days * 24 + hours;

    if (compact) {
        return (
            <span className="inline-flex items-center gap-1 bg-black/25 px-2 py-0.5 rounded text-[11px] font-mono text-amber-300 ml-1.5 border border-white/10 shrink-0">
                <Clock className="h-3.5 w-3.5 animate-pulse text-amber-300" />
                Ends in: {String(totalHours).padStart(2, '0')}h {String(minutes).padStart(2, '0')}m {String(seconds).padStart(2, '0')}s
            </span>
        );
    }

    if (variant === "light-pink") {
        return (
            <div className="flex flex-col items-center justify-center gap-2 bg-rose-50/80 border border-rose-100 rounded-xl px-4 py-3 text-rose-700 w-full">
                <div className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4 shrink-0 animate-pulse text-rose-500" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600">Offer Ends In</span>
                </div>
                <div className="flex items-center gap-1.5 font-mono text-sm font-bold">
                    <span className="bg-rose-100 px-2 py-0.5 rounded border border-rose-200/50 text-rose-700 min-w-[32px] text-center">
                        {String(totalHours).padStart(2, '0')}
                    </span>
                    <span className="text-rose-300 font-sans">:</span>
                    <span className="bg-rose-100 px-2 py-0.5 rounded border border-rose-200/50 text-rose-700 min-w-[32px] text-center">
                        {String(minutes).padStart(2, '0')}
                    </span>
                    <span className="text-rose-300 font-sans">:</span>
                    <span className="bg-rose-100 px-2 py-0.5 rounded border border-rose-200/50 text-rose-700 min-w-[32px] text-center animate-pulse">
                        {String(seconds).padStart(2, '0')}
                    </span>
                </div>
            </div>
        );
    }

    if (variant === "pink") {
        return (
            <div className="flex flex-col items-center justify-center gap-2 bg-pink-500/10 border border-pink-500/30 rounded-xl px-4 py-3 text-pink-200 w-full">
                <div className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4 shrink-0 animate-pulse text-pink-400" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-pink-400">Offer Ends In</span>
                </div>
                <div className="flex items-center gap-1.5 font-mono text-sm font-bold">
                    <span className="bg-pink-500/20 px-2 py-0.5 rounded border border-pink-500/30 text-white min-w-[32px] text-center">
                        {String(totalHours).padStart(2, '0')}
                    </span>
                    <span className="text-pink-400 font-sans">:</span>
                    <span className="bg-pink-500/20 px-2 py-0.5 rounded border border-pink-500/30 text-white min-w-[32px] text-center">
                        {String(minutes).padStart(2, '0')}
                    </span>
                    <span className="text-pink-400 font-sans">:</span>
                    <span className="bg-pink-500/20 px-2 py-0.5 rounded border border-pink-500/30 text-white min-w-[32px] text-center animate-pulse">
                        {String(seconds).padStart(2, '0')}
                    </span>
                </div>
            </div>
        );
    }
    if (variant === "purple") {
        return (
            <div className="flex flex-col items-center justify-center gap-1.5 bg-purple-100 border border-purple-300/80 rounded-xl px-3 py-2 w-full relative overflow-hidden shadow-xs">
                <div className="flex items-center gap-1 z-10">
                    <Clock className="h-3 w-3 shrink-0 animate-pulse text-purple-700" />
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-700 font-inter">Offer Ends In</span>
                </div>
                <div className="flex items-center gap-1.5 font-mono text-xs font-bold z-10">
                    <span className="bg-white px-2 py-0.5 rounded-lg border border-purple-200 text-purple-700 min-w-[30px] text-center shadow-sm">
                        {String(totalHours).padStart(2, '0')}
                    </span>
                    <span className="text-purple-500 font-sans font-bold">:</span>
                    <span className="bg-white px-2 py-0.5 rounded-lg border border-purple-200 text-purple-700 min-w-[30px] text-center shadow-sm">
                        {String(minutes).padStart(2, '0')}
                    </span>
                    <span className="text-purple-500 font-sans font-bold">:</span>
                    <span className="bg-white px-2 py-0.5 rounded-lg border border-purple-200 text-purple-700 min-w-[30px] text-center animate-pulse shadow-sm">
                        {String(seconds).padStart(2, '0')}
                    </span>
                </div>
            </div>
        );
    }


        <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-2.5 text-red-200">
            <Clock className="h-5 w-5 shrink-0 animate-pulse text-red-400" />
            <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-red-400">Offer Ends In</span>
                <div className="flex items-center gap-2 font-mono text-sm font-bold">
                    <span className="bg-red-500/20 px-2 py-0.5 rounded border border-red-500/30 text-white min-w-[32px] text-center">
                        {String(totalHours).padStart(2, '0')}
                    </span>
                    <span className="text-red-400 font-sans">:</span>
                    <span className="bg-red-500/20 px-2 py-0.5 rounded border border-red-500/30 text-white min-w-[32px] text-center">
                        {String(minutes).padStart(2, '0')}
                    </span>
                    <span className="text-red-400 font-sans">:</span>
                    <span className="bg-red-500/20 px-2 py-0.5 rounded border border-red-500/30 text-white min-w-[32px] text-center animate-pulse">
                        {String(seconds).padStart(2, '0')}
                    </span>
                </div>
            </div>
        </div>
    
}
