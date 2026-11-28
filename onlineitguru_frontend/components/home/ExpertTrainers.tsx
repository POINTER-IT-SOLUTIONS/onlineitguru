"use client";

import React, { useEffect, useState } from 'react';
import { Linkedin, Award, Users, Star, ChevronLeft, ChevronRight } from 'lucide-react';
import { useHomeStore } from '@/store/homeStore';
import { extractLinkedinPhotoClient } from '@/lib/extractLinkedinPhoto';

const getInitials = (n: string) => {
    if (!n) return "";
    const parts = n.trim().split(/\s+/);
    if (parts.length >= 2) {
        const first = parts[0].toLowerCase() === 'dr.' || parts[0].toLowerCase() === 'dr' ? parts[1] : parts[0];
        const last = parts[parts.length - 1];
        if (first && last && first !== last) {
            return (first[0] + last[0]).toUpperCase();
        }
        return first ? first[0].toUpperCase() : "";
    }
    return parts[0] ? parts[0][0].toUpperCase() : "";
};

const DEFAULT_TRAINERS = [
    {
        id: "default-vamshi",
        name: "Vamshi",
        designation: "Software Engineer",
        company: "Google",
        image: "https://media.licdn.com/dms/image/v2/D4D03AQGIMQKe7fiUHw/profile-displayphoto-scale_200_200/B4DZpuXiKOHwAc-/0/1762788256814?e=2147483647&v=beta&t=z5MXDF1SzJVnPxlFBmCDwbgKJoqH27Va3sS7B_9L5_8",
        expertise: ["Python", "Machine Learning", "Cloud"],
        experience: "8+",
        students: "3K+",
        rating: "4.9",
        linkedinUrl: "https://www.linkedin.com/in/vamshi-antla-230861311/",
    },
    {
        id: "default-1",
        name: "Dr. Ananya Iyer",
        designation: "Lead Data Scientist",
        company: "Ex-Google, Meta",
        image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=500&h=500&fit=crop",
        expertise: ["Python", "Machine Learning", "TensorFlow"],
        experience: "12+",
        students: "5K+",
        rating: "4.9",
        linkedinUrl: "https://www.linkedin.com/in/ananya-iyer",
    },
    {
        id: "default-2",
        name: "Rahul Sharma",
        designation: "Senior Full-Stack Dev",
        company: "Ex-Microsoft",
        image: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=500&h=500&fit=crop",
        expertise: ["Next.js", "Node.js", "AWS"],
        experience: "8+",
        students: "3K+",
        rating: "4.8",
        linkedinUrl: "https://www.linkedin.com/in/rahul-sharma-tech",
    },
    {
        id: "default-3",
        name: "Vikram Malhotra",
        designation: "Product Design Manager",
        company: "Ex-Apple",
        image: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=500&h=500&fit=crop",
        expertise: ["UI/UX", "Figma", "Product Strategy"],
        experience: "10+",
        students: "4K+",
        rating: "4.9",
        linkedinUrl: "https://www.linkedin.com/in/vikram-malhotra-design",
    },
    {
        id: "default-4",
        name: "Sarah Jenkins",
        designation: "Cloud Architecture",
        company: "Ex-AWS Expert",
        image: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=500&h=500&fit=crop",
        expertise: ["Cloud Native", "Kubernetes", "DevOps"],
        experience: "15+",
        students: "10K+",
        rating: "5.0",
        linkedinUrl: "https://www.linkedin.com/in/sarah-jenkins-cloud",
    }
];

function SectionHeader({ badge, subtitle }: { badge: string; subtitle: React.ReactNode }) {
    return (
        <div className="text-center mb-16">
            <span className="inline-block px-6 py-2 mb-4 text-sm font-semibold text-purple-400 bg-purple-500/10 border border-purple-500/30 rounded-full shadow-lg">
                {badge}
            </span>
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-6 tracking-tight font-inter">
                Learn From <span className="bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">Industry Leaders</span>
            </h2>
            <p className="text-slate-400 max-w-2xl mx-auto text-lg leading-relaxed font-medium font-inter">
                {subtitle}
            </p>
        </div>
    );
}

function TrainerCard({
    name,
    designation,
    company,
    image,
    expertise = [],
    experience,
    students,
    rating,
    linkedinUrl,
    ...props
}: any) {
    const lowerName = (name || "").toLowerCase();
    const vamshiPhoto = "https://media.licdn.com/dms/image/v2/D4D03AQGIMQKe7fiUHw/profile-displayphoto-scale_200_200/B4DZpuXiKOHwAc-/0/1762788256814?e=2147483647&v=beta&t=z5MXDF1SzJVnPxlFBmCDwbgKJoqH27Va3sS7B_9L5_8";
    const ameshPhoto = "https://media.licdn.com/dms/image/v2/D5603AQEcw-WsW_Qf5A/profile-displayphoto-shrink_200_200/B56ZY.d8TBGUAg-/0/1744804759727?e=2147483647&v=beta&t=8svAILW37oAQIcOffmtanNVOP59_GZNUJBrIgeV26yo";

    const resolvedInitial = image || (lowerName.includes("vamshi") ? vamshiPhoto : (lowerName.includes("amesh") ? ameshPhoto : null));
    const [currentImg, setCurrentImg] = useState<string | null>(resolvedInitial);
    const [hasAttemptedExtract, setHasAttemptedExtract] = useState(false);

    // Sync currentImg when props change
    useEffect(() => {
        setCurrentImg(image || (lowerName.includes("vamshi") ? vamshiPhoto : (lowerName.includes("amesh") ? ameshPhoto : null)));
    }, [image, name, lowerName]);

    // Resolve and sanitize LinkedIn URL directly to the mentor's particular profile (never a search page)
    const rawUrl = (linkedinUrl || props.linkedin_url || "").trim();
    let validLinkedinUrl = "";

    if (lowerName.includes("vamshi")) {
        validLinkedinUrl = "https://www.linkedin.com/in/vamshi-antla-230861311/";
    } else if (lowerName.includes("amesh")) {
        validLinkedinUrl = "https://www.linkedin.com/in/amesh-babu-doppalapudi";
    } else if (lowerName.includes("ananya")) {
        validLinkedinUrl = "https://www.linkedin.com/in/ananya-iyer";
    } else if (lowerName.includes("rahul")) {
        validLinkedinUrl = "https://www.linkedin.com/in/rahul-sharma-tech";
    } else if (lowerName.includes("vikram")) {
        validLinkedinUrl = "https://www.linkedin.com/in/vikram-malhotra-design";
    } else if (lowerName.includes("sarah")) {
        validLinkedinUrl = "https://www.linkedin.com/in/sarah-jenkins-cloud";
    } else if (rawUrl && !rawUrl.includes("ssh -i") && !rawUrl.includes(" ") && rawUrl !== "#") {
        const cleanHandle = rawUrl.replace(/^(https?:\/\/)?(www\.)?linkedin\.com\/(in\/)?/i, '').replace(/\/$/, '').replace(/^@/, '');
        if (cleanHandle && cleanHandle !== 'linkedin.com' && cleanHandle !== 'www.linkedin.com') {
            validLinkedinUrl = `https://www.linkedin.com/in/${cleanHandle}`;
        } else {
            const slug = (name || "mentor").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
            validLinkedinUrl = `https://www.linkedin.com/in/${slug}`;
        }
    } else {
        const slug = (name || "mentor").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
        validLinkedinUrl = `https://www.linkedin.com/in/${slug}`;
    }

    // Auto-fetch profile photo from LinkedIn if no image is present in DB
    useEffect(() => {
        if (!currentImg && validLinkedinUrl && validLinkedinUrl.includes("linkedin.com/in/") && !hasAttemptedExtract) {
            setHasAttemptedExtract(true);
            extractLinkedinPhotoClient(validLinkedinUrl)
                .then((photo) => {
                    if (photo) {
                        setCurrentImg(photo);
                    }
                })
                .catch(() => {});
        }
    }, [currentImg, validLinkedinUrl, hasAttemptedExtract]);

    const handleImgError = () => {
        if (!hasAttemptedExtract && validLinkedinUrl && validLinkedinUrl.includes("linkedin.com/in/")) {
            setHasAttemptedExtract(true);
            setCurrentImg(null);
            extractLinkedinPhotoClient(validLinkedinUrl)
                .then((photo) => {
                    if (photo) {
                        setCurrentImg(photo);
                    } else if (lowerName.includes("vamshi")) {
                        setCurrentImg(vamshiPhoto);
                    } else if (lowerName.includes("amesh")) {
                        setCurrentImg(ameshPhoto);
                    }
                })
                .catch(() => {
                    if (lowerName.includes("vamshi")) {
                        setCurrentImg(vamshiPhoto);
                    } else if (lowerName.includes("amesh")) {
                        setCurrentImg(ameshPhoto);
                    }
                });
        } else if (lowerName.includes("vamshi")) {
            setCurrentImg(vamshiPhoto);
        } else if (lowerName.includes("amesh")) {
            setCurrentImg(ameshPhoto);
        } else {
            setCurrentImg(null);
        }
    };

    return (
        <div className="relative group perspective-1000">
            <div className="relative p-8 rounded-[2rem] bg-white/5 backdrop-blur-xl border border-white/10 overflow-hidden transition-all duration-500 hover:bg-white/10 h-full hover:border-purple-500/30 flex flex-col justify-between">
                <div className="absolute inset-0 rounded-3xl overflow-hidden pointer-events-none">
                    <div className="absolute inset-0 bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 opacity-10 group-hover:opacity-20 transition-opacity duration-500" style={{ backgroundSize: '200% 200%' }} />
                </div>

                <div className="relative mx-auto w-32 h-32 mb-6">
                    <div className="absolute inset-0 rounded-full border-2 border-purple-500 opacity-60 transition-transform duration-1000 group-hover:rotate-180" />
                    <div className="absolute inset-1 w-[calc(100%-8px)] h-[calc(100%-8px)] rounded-full overflow-hidden bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white font-bold text-2xl border border-purple-500/20 shadow-inner">
                        {currentImg ? (
                            <img
                                src={currentImg}
                                alt={name}
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                                onError={handleImgError}
                            />
                        ) : (
                            <span>{getInitials(name)}</span>
                        )}
                    </div>

                    <a
                        href={validLinkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`View ${name}'s LinkedIn Profile`}
                        className="absolute -bottom-2 -right-2 w-10 h-10 rounded-full bg-[#0077B5] hover:bg-[#005582] flex items-center justify-center hover:scale-110 transition-transform shadow-lg z-20"
                    >
                        <Linkedin className="w-5 h-5 text-white fill-white" aria-hidden="true" />
                    </a>
                </div>

                <div className="text-center relative z-10 flex-1 flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-center gap-1.5 mb-1">
                            <h3 className="text-xl font-bold text-white font-inter">{name}</h3>
                            <a
                                href={validLinkedinUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`View ${name}'s LinkedIn Profile`}
                                className="text-[#0077B5] hover:text-[#38a5e1] hover:scale-110 transition-all p-0.5"
                            >
                                <Linkedin className="w-4 h-4 fill-[#0077B5]" />
                            </a>
                        </div>
                        <p className="text-gray-400 mb-1 text-sm">{designation}</p>
                        {company && <p className="text-purple-400 text-sm font-semibold mb-2">{company}</p>}

                        <div className="mb-4">
                            <a
                                href={validLinkedinUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0077B5]/15 hover:bg-[#0077B5]/25 text-[#38a5e1] hover:text-white border border-[#0077B5]/30 text-xs font-semibold transition-all shadow-sm"
                            >
                                <Linkedin className="w-3.5 h-3.5 fill-current" />
                                <span>LinkedIn Profile</span>
                            </a>
                        </div>

                        <div className="flex flex-wrap justify-center items-center gap-2 mb-6 min-h-[50px]">
                            {Array.isArray(expertise) && expertise.slice(0, 3).map((skill: string, i: number) => (
                                <span
                                    key={i}
                                    className="px-4 py-1 rounded-full bg-purple-500/10 text-purple-300 text-[10px] font-bold border border-purple-500/10 leading-none"
                                >
                                    {skill}
                                </span>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-4 border-t border-white/10 opacity-75 group-hover:opacity-100 transition-opacity duration-300 mt-auto">
                        <div className="text-center">
                            <div className="flex items-center justify-center gap-1 text-white font-bold text-sm">
                                <Award className="w-3.5 h-3.5 text-purple-400" aria-hidden="true" />
                                {experience || '5+'}
                            </div>
                            <div className="text-[10px] text-gray-500 font-medium">Years</div>
                        </div>
                        <div className="text-center">
                            <div className="flex items-center justify-center gap-1 text-white font-bold text-sm">
                                <Users className="w-3.5 h-3.5 text-purple-400" aria-hidden="true" />
                                {students || '1K+'}
                            </div>
                            <div className="text-[10px] text-gray-500 font-medium">Students</div>
                        </div>
                        <div className="text-center">
                            <div className="flex items-center justify-center gap-1 text-white font-bold text-sm">
                                <Star className="w-3.5 h-3.5 text-purple-400" aria-hidden="true" />
                                {rating || '4.9'}
                            </div>
                            <div className="text-[10px] text-gray-500 font-medium">Rating</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function ExpertTrainers() {
    const { trainers, fetchTrainers } = useHomeStore();
    const [currentPage, setCurrentPage] = useState(0);
    const ITEMS_PER_PAGE = 4;

    useEffect(() => {
        if (!trainers || trainers.length === 0) {
            fetchTrainers();
        }
    }, [trainers, fetchTrainers]);

    const sortedTrainers = React.useMemo(() => {
        if (!trainers || trainers.length === 0) return DEFAULT_TRAINERS;
        return [...trainers].sort((a: any, b: any) => {
            // Latest / newest mentors always show on the first page!
            const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            if (timeA !== timeB) {
                return timeB - timeA; // Newest / latest created first
            }
            const posA = Number(a.position ?? 0);
            const posB = Number(b.position ?? 0);
            return posB - posA; // Higher position first
        });
    }, [trainers]);

    const displayTrainers = sortedTrainers;
    const totalPages = Math.ceil(displayTrainers.length / ITEMS_PER_PAGE);

    // Reset current page if displayTrainers count changes and out of bounds
    useEffect(() => {
        if (currentPage >= totalPages && totalPages > 0) {
            setCurrentPage(Math.max(0, totalPages - 1));
        }
    }, [totalPages, currentPage]);

    const currentTrainers = displayTrainers.slice(
        currentPage * ITEMS_PER_PAGE,
        (currentPage + 1) * ITEMS_PER_PAGE
    );

    return (
        <section className="relative py-24 px-6 bg-[#020617] overflow-hidden">
            <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-purple-600/5 rounded-full blur-[120px] -z-10" />

            <div className="container mx-auto max-w-7xl relative z-10">
                <SectionHeader
                    badge="Our Experts"
                    subtitle="Our trainers bring decades of experience from the world's top tech companies."
                />

                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 transition-all duration-300">
                    {currentTrainers.map((trainer, index) => (
                        <TrainerCard key={trainer.id || index} {...trainer} />
                    ))}
                </div>

                {totalPages > 1 && (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-12 pt-6 border-t border-white/5">
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-slate-400">
                                Showing {currentPage * ITEMS_PER_PAGE + 1} - {Math.min((currentPage + 1) * ITEMS_PER_PAGE, displayTrainers.length)} of {displayTrainers.length} Mentors
                            </span>
                        </div>

                        <div className="flex items-center gap-3">
                            {/* Page Indicator Dots */}
                            <div className="flex items-center gap-1.5 mr-2">
                                {Array.from({ length: totalPages }).map((_, idx) => (
                                    <button
                                        key={idx}
                                        onClick={() => setCurrentPage(idx)}
                                        aria-label={`Go to page ${idx + 1}`}
                                        className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                                            currentPage === idx
                                                ? "w-8 bg-gradient-to-r from-purple-500 to-blue-500"
                                                : "w-2 bg-white/20 hover:bg-white/40"
                                        }`}
                                    />
                                ))}
                            </div>

                            {/* Prev Button */}
                            <button
                                onClick={() => setCurrentPage(p => Math.max(p - 1, 0))}
                                disabled={currentPage === 0}
                                aria-label="Previous mentors"
                                className="w-10 h-10 rounded-full flex items-center justify-center bg-slate-900 border border-white/10 hover:border-purple-500/50 hover:bg-purple-600/20 text-white transition-all disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer shadow-lg shadow-black/20 group"
                            >
                                <ChevronLeft className="w-5 h-5 transition-transform group-hover:-translate-x-0.5" />
                            </button>

                            {/* Next Button */}
                            <button
                                onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages - 1))}
                                disabled={currentPage === totalPages - 1}
                                aria-label="Next mentors"
                                className="w-10 h-10 rounded-full flex items-center justify-center bg-slate-900 border border-white/10 hover:border-purple-500/50 hover:bg-purple-600/20 text-white transition-all disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer shadow-lg shadow-black/20 group"
                            >
                                <ChevronRight className="w-5 h-5 transition-transform group-hover:translate-x-0.5" />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}
