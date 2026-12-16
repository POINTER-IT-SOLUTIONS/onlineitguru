"use client";

import { useEffect, useState } from "react";
import { useAdminStore } from "@/store/adminStore";
import { Search, Mail, Phone, Calendar, ArrowLeft, ArrowRight, Eye, Shield, Globe, Award } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function EnquiryManagement() {
    const [searchQuery, setSearchQuery] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedEnquiry, setSelectedEnquiry] = useState<any | null>(null);

    const {
        adminEnquiries,
        enquiriesPagination,
        fetchEnquiries,
        isLoading,
        error
    } = useAdminStore();

    useEffect(() => {
        fetchEnquiries(currentPage, 10, searchQuery);
    }, [currentPage, searchQuery, fetchEnquiries]);

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchQuery(e.target.value);
        setCurrentPage(1);
    };

    const handlePageChange = (page: number) => {
        if (enquiriesPagination && page >= 1 && page <= enquiriesPagination.totalPages) {
            setCurrentPage(page);
        }
    };

    return (
        <div className="space-y-6 font-inter">
            {/* Page Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Leads & Enquiries</h1>
                    <p className="text-sm text-slate-500 mt-1">Track and manage student free trial requests, queries, and corporate forms.</p>
                </div>
            </div>

            {/* Filter Bar */}
            <div className="flex flex-col sm:flex-row items-center gap-4 bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                <div className="relative w-full max-w-md flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search by name, email or phone..."
                        value={searchQuery}
                        onChange={handleSearchChange}
                        className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg outline-none text-sm focus:border-indigo-500 transition-colors text-slate-800"
                    />
                </div>
                <div className="text-xs text-slate-500 font-medium">
                    {enquiriesPagination?.total || 0} enquiries found
                </div>
            </div>

            {/* Content List / Table */}
            <div className="bg-white border border-slate-100 rounded-xl shadow-sm overflow-hidden">
                {isLoading ? (
                    <div className="p-12 flex flex-col items-center justify-center space-y-3">
                        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                        <span className="text-sm text-slate-500 font-medium">Loading enquiries...</span>
                    </div>
                ) : error ? (
                    <div className="p-8 text-center text-red-500 font-medium">
                        {error}
                    </div>
                ) : adminEnquiries.length === 0 ? (
                    <div className="p-12 text-center text-slate-500 font-medium">
                        No enquiries found.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100">
                                    <th className="p-4">Student Details</th>
                                    <th className="p-4">Course Interest</th>
                                    <th className="p-4">Format</th>
                                    <th className="p-4">Source</th>
                                    <th className="p-4">Date</th>
                                    <th className="p-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {adminEnquiries.map((enquiry) => (
                                    <tr key={enquiry.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                                        <td className="p-4">
                                            <div className="font-bold text-slate-800">{enquiry.name}</div>
                                            <div className="flex flex-col space-y-0.5 text-xs text-slate-500 mt-1">
                                                <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5 text-slate-400" /> {enquiry.email}</span>
                                                <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-slate-400" /> {enquiry.countryCode} {enquiry.phone}</span>
                                            </div>
                                        </td>
                                        <td className="p-4 font-semibold text-slate-700">
                                            {enquiry.course || <span className="text-slate-400 italic">No specific course</span>}
                                            {(enquiry.selfPacedPrice || enquiry.livePrice) ? (
                                                <div className="text-xs text-indigo-600 font-bold mt-0.5">
                                                    ₹{Number(enquiry.selfPacedPrice || enquiry.livePrice).toLocaleString("en-IN")}
                                                </div>
                                            ) : null}
                                        </td>
                                        <td className="p-4">
                                            {enquiry.selfPaced ? (
                                                <Badge className="bg-blue-50 text-blue-700 hover:bg-blue-50 border border-blue-100 rounded-full font-medium">Self-Paced</Badge>
                                            ) : (
                                                <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50 border border-emerald-100 rounded-full font-medium">Live Online</Badge>
                                            )}
                                        </td>
                                        <td className="p-4">
                                            <Badge variant="outline" className="text-slate-600 border-slate-200 capitalize rounded-md font-medium">
                                                {String(enquiry.source || "Unknown").replace(/_/g, " ")}
                                            </Badge>
                                        </td>
                                        <td className="p-4 text-slate-500 text-xs font-medium">
                                            <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-slate-400" /> {new Date(enquiry.createdAt).toLocaleDateString()}</span>
                                        </td>
                                        <td className="p-4 text-right">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => setSelectedEnquiry(enquiry)}
                                                className="text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 font-bold"
                                            >
                                                <Eye className="w-4 h-4 mr-1.5" /> View Details
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Pagination Footer */}
                {enquiriesPagination && enquiriesPagination.totalPages > 1 && (
                    <div className="p-4 border-t border-slate-100 flex items-center justify-between">
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={currentPage === 1 || isLoading}
                            onClick={() => handlePageChange(currentPage - 1)}
                            className="gap-1 border-slate-200 hover:bg-slate-50"
                        >
                            <ArrowLeft className="w-4 h-4" /> Previous
                        </Button>
                        <span className="text-xs font-bold text-slate-500">
                            Page {currentPage} of {enquiriesPagination.totalPages}
                        </span>
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={currentPage === enquiriesPagination.totalPages || isLoading}
                            onClick={() => handlePageChange(currentPage + 1)}
                            className="gap-1 border-slate-200 hover:bg-slate-50"
                        >
                            Next <ArrowRight className="w-4 h-4" />
                        </Button>
                    </div>
                )}
            </div>

            {/* Details Modal */}
            {selectedEnquiry && (
                <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div
                        className="bg-white rounded-2xl max-w-2xl w-full border border-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in fade-in-50 zoom-in-95 duration-200"
                    >
                        {/* Modal Header */}
                        <div className="bg-gradient-to-r from-[#0f1f45] to-[#1a3270] p-6 text-white flex justify-between items-center">
                            <div>
                                <h3 className="text-lg font-bold">Enquiry Lead Details</h3>
                                <p className="text-xs text-white/70 mt-1">ID: {selectedEnquiry.id}</p>
                            </div>
                            <button
                                onClick={() => setSelectedEnquiry(null)}
                                className="text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-2 rounded-full transition-colors text-sm font-bold w-9 h-9 flex items-center justify-center"
                            >
                                ✕
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-6 overflow-y-auto space-y-6">
                            {/* Student Profile Block */}
                            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex flex-col sm:flex-row justify-between gap-4">
                                <div className="space-y-1">
                                    <div className="text-xs text-slate-400 font-bold uppercase tracking-wider">Student Name</div>
                                    <div className="text-lg font-bold text-slate-800">{selectedEnquiry.name}</div>
                                    {selectedEnquiry.companyName && (
                                        <div className="text-xs text-slate-500 font-medium">Company: <strong className="text-slate-700">{selectedEnquiry.companyName}</strong></div>
                                    )}
                                </div>
                                <div className="space-y-1 sm:text-right">
                                    <div className="text-xs text-slate-400 font-bold uppercase tracking-wider">Location context</div>
                                    <div className="text-sm font-semibold text-slate-700">{selectedEnquiry.country || "Unknown Location"}</div>
                                    <div className="text-xs text-slate-500 font-bold">Code: {selectedEnquiry.countryCode}</div>
                                </div>
                            </div>

                            {/* Main Grid Info */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="border border-slate-100 p-4 rounded-xl space-y-1 bg-white shadow-sm">
                                    <div className="text-xs text-slate-400 font-bold uppercase tracking-wider">Contact Email</div>
                                    <div className="text-sm font-semibold text-indigo-600 flex items-center gap-1.5">
                                        <Mail className="w-4 h-4 text-indigo-500" /> {selectedEnquiry.email}
                                    </div>
                                </div>
                                <div className="border border-slate-100 p-4 rounded-xl space-y-1 bg-white shadow-sm">
                                    <div className="text-xs text-slate-400 font-bold uppercase tracking-wider">Contact Phone</div>
                                    <div className="text-sm font-semibold text-indigo-600 flex items-center gap-1.5">
                                        <Phone className="w-4 h-4 text-indigo-500" /> {selectedEnquiry.countryCode} {selectedEnquiry.phone}
                                    </div>
                                </div>
                            </div>

                            {/* Course / Pricing block */}
                            <div className="border border-slate-100 p-5 rounded-xl space-y-4 bg-white shadow-sm">
                                <div className="flex items-center justify-between border-b border-slate-50 pb-3">
                                    <div className="space-y-0.5">
                                        <div className="text-xs text-slate-400 font-bold uppercase tracking-wider">Selected Course</div>
                                        <div className="text-base font-bold text-slate-800">{selectedEnquiry.course || "No specific course"}</div>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-xs text-slate-400 font-bold uppercase tracking-wider">Format</div>
                                        {selectedEnquiry.selfPaced ? (
                                            <Badge className="bg-blue-50 text-blue-700 hover:bg-blue-50 mt-1">Self-Paced</Badge>
                                        ) : (
                                            <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50 mt-1">Live Online</Badge>
                                        )}
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <div className="text-xs text-slate-400 font-bold">
                                            {selectedEnquiry.selfPaced ? "Self-Paced Price" : "Live Price"}
                                        </div>
                                        <div className="text-sm font-bold text-slate-800 mt-0.5">
                                            {selectedEnquiry.selfPacedPrice || selectedEnquiry.livePrice
                                                ? `₹${Number(selectedEnquiry.selfPacedPrice || selectedEnquiry.livePrice).toLocaleString("en-IN")}`
                                                : "—"}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-xs text-slate-400 font-bold">Source Tag</div>
                                        <div className="text-sm font-bold text-slate-800 capitalize mt-0.5">
                                            {String(selectedEnquiry.source || "contact").replace(/_/g, " ")}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Message / Comments */}
                            <div className="space-y-2">
                                <div className="text-xs text-slate-400 font-bold uppercase tracking-wider">Submitted Message</div>
                                <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                                    {selectedEnquiry.message || <span className="text-slate-400 italic">No message provided</span>}
                                </div>
                            </div>

                            {/* Custom Payload metadata (Page & Course Journey) */}
                            {(selectedEnquiry.customValues?.currentPagePath ||
                                (Array.isArray(selectedEnquiry.customValues?.exploredCourses) &&
                                    selectedEnquiry.customValues.exploredCourses.length > 0) ||
                                (Array.isArray(selectedEnquiry.customValues?.exploredPages) &&
                                    selectedEnquiry.customValues.exploredPages.length > 0)) && (
                                <div className="border border-indigo-100 p-4 rounded-xl bg-indigo-50/50 space-y-2.5">
                                    <div className="text-xs text-indigo-700 font-bold uppercase tracking-wider">
                                        Page &amp; Course Exploration Journey
                                    </div>
                                    {selectedEnquiry.customValues?.currentPagePath && (
                                        <div className="text-xs text-slate-700">
                                            <span className="font-semibold text-slate-500">Submitted From: </span>
                                            <span className="font-semibold">
                                                {selectedEnquiry.customValues.currentPageTitle
                                                    ? `${selectedEnquiry.customValues.currentPageTitle} `
                                                    : ""}
                                            </span>
                                            <code className="px-1.5 py-0.5 bg-white rounded border border-indigo-100 text-indigo-700">
                                                {selectedEnquiry.customValues.currentPagePath}
                                            </code>
                                        </div>
                                    )}
                                    {Array.isArray(selectedEnquiry.customValues?.exploredCourses) &&
                                        selectedEnquiry.customValues.exploredCourses.length > 0 && (
                                            <div className="text-xs text-slate-700">
                                                <span className="font-semibold text-slate-500">Courses Explored: </span>
                                                <span className="font-semibold text-slate-800">
                                                    {selectedEnquiry.customValues.exploredCourses.join(", ")}
                                                </span>
                                            </div>
                                        )}
                                    {Array.isArray(selectedEnquiry.customValues?.exploredPages) &&
                                        selectedEnquiry.customValues.exploredPages.length > 0 && (
                                            <div className="text-xs text-slate-600">
                                                <span className="font-semibold text-slate-500">Recent Pages: </span>
                                                <span>
                                                    {selectedEnquiry.customValues.exploredPages.join(" → ")}
                                                </span>
                                            </div>
                                        )}
                                </div>
                            )}

                        </div>

                        {/* Modal Footer */}
                        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
                            <Button
                                variant="outline"
                                onClick={() => setSelectedEnquiry(null)}
                                className="border-slate-200 hover:bg-slate-100 text-slate-700 font-bold rounded-lg"
                            >
                                Close
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
