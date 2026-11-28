"use client";

import React, { useState, useEffect } from "react";
import { X, Sparkles, ArrowRight } from "lucide-react";
import axiosClient from "@/lib/axios-client";
import Link from "next/link";

interface GlobalOfferItem {
    id: string;
    courseId: string | null;
    price: string | number;
    message: string;
    fromDate: string;
    toDate: string;
}

function getActiveGlobalOffer(items: GlobalOfferItem[]): GlobalOfferItem | null {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return items.find((o) => {
        const start = new Date(o.fromDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(o.toDate);
        end.setHours(23, 59, 59, 999);
        if (isNaN(start.getTime()) || isNaN(end.getTime())) return true;
        return now >= start && now <= end;
    }) || null;
}

export default function GlobalAnnouncementBar() {
    const [offer, setOffer] = useState<any>({
        message: "Transform Your Career with Expert-Led IT Training. Flat discounts active!"
    });
    const [isVisible, setIsVisible] = useState(true);

    useEffect(() => {
        const hasCookie = document.cookie.split('; ').find(row => row.startsWith('dismiss_global_offer='));
        if (hasCookie?.split('=')[1] === 'true') {
            setIsVisible(false);
            return;
        }

        async function loadOffer() {
            try {
                const { data } = await axiosClient.get('/public/course-offers?limit=100');
                const items: GlobalOfferItem[] = data?.data?.items || data?.data || [];
                const active = getActiveGlobalOffer(items);
                if (active) {
                    setOffer(active);
                }
            } catch (err: any) {
                console.warn('[GlobalOffer] client fetch failed:', err?.message);
            }
        }

        loadOffer();
    }, []);

    const handleDismiss = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsVisible(false);
        // Set cookie expiring in 7 days
        document.cookie = "dismiss_global_offer=true; path=/; max-age=" + 60 * 60 * 24 * 7;
    };

    if (!offer || !isVisible) return null;

    return (
        <div className="relative w-full bg-gradient-to-r from-violet-600 via-indigo-600 to-purple-600 text-white py-2 px-6 flex items-center justify-center text-xs sm:text-sm font-semibold shadow-md z-[60] border-b border-indigo-500/20 h-10 select-none">
            <div className="flex items-center gap-2 max-w-4xl text-center pr-8 sm:pr-0">
                <Sparkles className="h-4 w-4 text-amber-300 shrink-0" aria-hidden="true" />
                <span className="bg-white/10 px-2 py-0.5 rounded text-[10px] sm:text-xs font-black uppercase tracking-wider">
                    Offer
                </span>
                <span className="truncate tracking-wide leading-relaxed">
                    {offer.message}
                </span>
                <Link href="/courses" className="underline hover:text-indigo-100 flex items-center gap-1 ml-1 cursor-pointer shrink-0 font-bold">
                    <span>Explore Now</span>
                    <ArrowRight className="h-3 w-3" />
                </Link>
            </div>
            <button
                onClick={handleDismiss}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-white/80 hover:text-white hover:bg-white/10 p-1 rounded-full transition-colors cursor-pointer"
                aria-label="Dismiss banner"
            >
                <X className="h-3.5 w-3.5" />
            </button>
        </div>
    );
}
