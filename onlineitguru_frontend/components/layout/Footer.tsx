"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Facebook, Twitter, Instagram, Linkedin, Mail, Phone, MapPin, Youtube } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useEffect } from "react";
import { useHomeStore } from "@/store/homeStore";
import Logo from "@/components/ui/Logo";

export default function Footer() {
    const pathname = usePathname();
    const isCheckout = pathname === '/enroll';
    const fetchPublicPages = useHomeStore((s) => s.fetchPublicPages);
    const publicPages = useHomeStore((s) => s.publicPages);

    useEffect(() => {
        if (publicPages.length === 0) {
            fetchPublicPages();
        }
    }, []);

    const legalSlugs = ['refund-policy', 'reschedule-policy', 'disclaimer', 'privacy-policy', 'terms-of-use', 'legal-notice'];
    const legalPages = publicPages.filter(p => legalSlugs.includes(p.slug));

    if (isCheckout) {
        return (
            <footer className="relative bg-[#020617] border-t border-white/10 text-slate-300 overflow-hidden">
                {/* Background Atmosphere - matching CourseBanner */}
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <div className="absolute top-[-40%] left-[-20%] w-[600px] h-[600px] bg-purple-600/5 rounded-full blur-[120px]" />
                    <div className="absolute bottom-[-40%] right-[-20%] w-[600px] h-[600px] bg-pink-600/5 rounded-full blur-[120px]" />
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,#020617_90%)]" />
                </div>

                <div className="max-w-7xl mx-auto px-6 lg:px-8 py-8 relative z-10">
                    <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-slate-500">
                        <p>&copy; {new Date().getFullYear()} CYNIX IT SOLUTIONS PVT. LTD. All rights reserved.</p>
                        <div className="flex flex-wrap justify-center gap-4 md:gap-6">
                            {legalPages.map(page => (
                                <Link key={page.id} href={`/p/${page.slug}`} className="text-[5px] hover:text-white transition-colors">
                                    {page.title}
                                </Link>
                            ))}
                        </div>
                    </div>
                </div>
            </footer>
        );
    }

    return (
        <footer className="relative bg-[#020617] border-t border-white/10 text-slate-300 overflow-hidden">
            {/* Background Atmosphere - matching CourseBanner */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-[-40%] left-[-20%] w-[600px] h-[600px] bg-purple-600/5 rounded-full blur-[120px]" />
                <div className="absolute bottom-[-40%] right-[-20%] w-[600px] h-[600px] bg-pink-600/5 rounded-full blur-[120px]" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,#020617_90%)]" />
            </div>

            <div className="max-w-7xl mx-auto px-6 lg:px-8 py-16 relative z-10">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">

                    {/* Brand & Description */}
                    <div className="space-y-6">
                        <Link href="/" className="inline-block group">
                            <Logo className="h-12 w-full" />
                        </Link>
                        <p className="text-white text-sm leading-relaxed">
                            Empowering the next generation of tech leaders with industry-aligned training, expert mentorship, and guaranteed placement support.
                        </p>
                        <div className="flex items-center gap-4">
                            <SocialLink href="https://www.facebook.com/onlineitguruedu" icon={Facebook} label="Visit our Facebook page" />
                            <SocialLink href="https://x.com/online_itguru" icon={Twitter} label="Visit our Twitter profile" />
                            <SocialLink href="https://www.instagram.com/onlineitguru_edu/" icon={Instagram} label="Visit our Instagram profile" />
                            <SocialLink href="https://www.linkedin.com/company/itguruindia" icon={Linkedin} label="Visit our LinkedIn company page" />
                            <SocialLink href="https://www.youtube.com/@Online_ITGuru" icon={Youtube} label="Visit our YouTube channel" />
                        </div>
                    </div>

                    {/* Explore */}
                    <div>
                        <h3 className="text-white font-bold font-inter text-lg mb-6">Explore</h3>
                        <ul className="space-y-4 text-sm">
                            <FooterLink href="/p/about-us">About Us</FooterLink>
                            <FooterLink href="/">Success Stories</FooterLink>
                            <FooterLink href="/contact">Become an Instructor</FooterLink>
                            <FooterLink href="/contact">Project Support</FooterLink>
                            <FooterLink href="/contact">Contact Us</FooterLink>
                        </ul>
                    </div>

                    {/* Contact Info */}
                    <div>
                        <h3 className="text-white font-bold font-inter text-lg mb-6">Contact Us</h3>
                        <ul className="space-y-4 text-sm">
                            <li className="flex items-start gap-3">
                                <MapPin className="w-5 h-5 text-indigo-400 shrink-0" />
                                <span>Myscape Weave, 4th floor, Sy No 322,<br />Myscape Rd, Nanakramguda,<br />Financial District, Hyderabad,<br />Telangana 500032</span>
                            </li>
                            <li className="flex items-center gap-3">
                                <Phone className="w-5 h-5 text-indigo-400 shrink-0" />
                                <span>+91 955 010 2466</span>
                            </li>
                            <li className="flex items-center gap-3">
                                <Mail className="w-5 h-5 text-indigo-400 shrink-0" />
                                <span>info@onlineitguru.com</span>
                            </li>
                        </ul>
                    </div>

                    {/* Newsletter */}
                    <div>
                        <h3 className="text-white font-bold font-inter text-lg mb-6">Stay Updated</h3>
                        <p className="text-white text-sm mb-4">
                            Subscribe to our newsletter for the latest tech trends and career tips.
                        </p>
                        <div className="flex flex-col gap-3">
                            <Input
                                type="email"
                                placeholder="Enter your email"
                                aria-label="Email address for newsletter subscription"
                                className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500 focus-visible:ring-purple-500"
                            />
                            <Button className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white w-full border border-white/10 shadow-lg shadow-purple-500/10">
                                Subscribe
                            </Button>
                        </div>
                    </div>
                </div>

                <div className="mt-16 pt-8 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-slate-500">
                    <p>&copy; {new Date().getFullYear()} CYNIX IT SOLUTIONS PVT. LTD. All rights reserved.</p>
                    <div className="flex flex-wrap justify-center gap-4 md:gap-6">
                        {legalPages.map(page => (
                            <Link key={page.id} href={`/p/${page.slug}`} className="text-[10px] hover:text-white transition-colors">
                                {page.title}
                            </Link>
                        ))}
                    </div>
                </div>
            </div>
        </footer>
    );
}

function SocialLink({ href, icon: Icon, label }: { href: string; icon: any; label: string }) {
    return (
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={label}
            className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:bg-gradient-to-br hover:from-purple-600 hover:to-blue-600 hover:text-white transition-all duration-300"
        >
            <Icon className="w-5 h-5" aria-hidden="true" />
        </a>
    );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
    return (
        <li>
            <Link href={href} className="hover:text-indigo-400 transition-colors inline-block">
                {children}
            </Link>
        </li>
    );
}
