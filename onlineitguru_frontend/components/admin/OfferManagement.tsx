"use client";

import React, { useState, useEffect } from "react";
import { Plus, Loader2, Tag, Calendar, Edit2, Trash2, AlertCircle, Percent, Megaphone } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { useAdminStore } from "@/store/adminStore";
import { CourseOfferItem, fetchAdminCourseOffers } from "@/lib/admin-api";

export default function OfferManagement() {
    const {
        adminOffers,
        offersPagination,
        isLoading,
        error,
        successMessage,
        fetchOffersList,
        createOfferItem,
        updateOfferItem,
        deleteOfferItem,
        clearMessages
    } = useAdminStore();

    const [page, setPage] = useState(1);

    // Dialog state
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [dialogMode, setDialogMode] = useState<"create" | "edit">("create");
    const [selectedOffer, setSelectedOffer] = useState<CourseOfferItem | null>(null);

    // Form fields
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");
    const [price, setPrice] = useState(""); // Stores discount percentage
    const [livePrice, setLivePrice] = useState(""); // Stores live price discount percentage
    const [message, setMessage] = useState("");

    // Local validation and saving states
    const [localError, setLocalError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Delete confirmation state
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [offerToDelete, setOfferToDelete] = useState<string | null>(null);

    useEffect(() => {
        // Fetch only global offers (courseId = null). We fetch page 1 to 10.
        fetchOffersList(page, 10);
    }, [page, fetchOffersList]);

    // Find currently active global offer (by checking current client date)
    const getActiveOffer = () => {
        if (!adminOffers || adminOffers.length === 0) return null;
        const now = new Date();
        now.setHours(0, 0, 0, 0);
        return adminOffers.find(offer => {
            const start = new Date(offer.fromDate);
            start.setHours(0, 0, 0, 0);
            const end = new Date(offer.toDate);
            end.setHours(23, 59, 59, 999);
            return now >= start && now <= end;
        }) || null;
    };

    const activeOffer = getActiveOffer();

    // Open create dialog
    const handleOpenCreate = () => {
        clearMessages();
        setLocalError(null);
        setDialogMode("create");
        setSelectedOffer(null);
        setFromDate("");
        setToDate("");
        setPrice("");
        setLivePrice("");
        setMessage("");
        setIsDialogOpen(true);
    };

    // Open edit dialog
    const handleOpenEdit = (offer: CourseOfferItem) => {
        clearMessages();
        setLocalError(null);
        setDialogMode("edit");
        setSelectedOffer(offer);

        // Extract YYYY-MM-DD from timestamp string
        const formattedFromDate = offer.fromDate ? offer.fromDate.split("T")[0] : "";
        const formattedToDate = offer.toDate ? offer.toDate.split("T")[0] : "";

        setFromDate(formattedFromDate);
        setToDate(formattedToDate);
        setPrice(String(offer.price));
        setLivePrice(offer.livePrice !== null && offer.livePrice !== undefined ? String(offer.livePrice) : "");
        setMessage(offer.message || "");
        setIsDialogOpen(true);
    };

    const checkDateOverlap = async (newFromDate: string, newToDate: string, currentOfferId?: string) => {
        try {
            const res = await fetchAdminCourseOffers(1, 100);
            if (res.success && res.data) {
                const allOffers = res.data.items || [];
                const globalOffers = allOffers.filter(offer => {
                    const isGlobal = !offer.courseId;
                    const isNotCurrent = currentOfferId ? offer.id !== currentOfferId : true;
                    return isGlobal && isNotCurrent;
                });

                const newStart = new Date(newFromDate);
                newStart.setHours(0, 0, 0, 0);
                const newEnd = new Date(newToDate);
                newEnd.setHours(23, 59, 59, 999);

                for (const offer of globalOffers) {
                    const offerStart = new Date(offer.fromDate);
                    offerStart.setHours(0, 0, 0, 0);
                    const offerEnd = new Date(offer.toDate);
                    offerEnd.setHours(23, 59, 59, 999);

                    if (newStart <= offerEnd && newEnd >= offerStart) {
                        return offer;
                    }
                }
            }
        } catch (err) {
            console.error("Error checking date overlap:", err);
        }
        return null;
    };

    // Handle form submit
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        clearMessages();
        setLocalError(null);

        const discountPercentage = Number(price);
        if (isNaN(discountPercentage) || discountPercentage <= 0 || discountPercentage > 100) {
            alert("Please enter a valid self-paced discount percentage between 1 and 100.");
            return;
        }

        let liveDiscountPercentage: number | null = null;
        if (livePrice.trim() !== "") {
            liveDiscountPercentage = Number(livePrice);
            if (isNaN(liveDiscountPercentage) || liveDiscountPercentage <= 0 || liveDiscountPercentage > 100) {
                alert("Please enter a valid live price discount percentage between 1 and 100.");
                return;
            }
        }

        setIsSubmitting(true);
        const overlappingOffer = await checkDateOverlap(fromDate, toDate, selectedOffer?.id);
        if (overlappingOffer) {
            const startFormatted = new Date(overlappingOffer.fromDate).toLocaleDateString();
            const endFormatted = new Date(overlappingOffer.toDate).toLocaleDateString();
            setLocalError(`This date range overlaps with an existing global offer (${startFormatted} to ${endFormatted}).`);
            setIsSubmitting(false);
            return;
        }

        if (dialogMode === "create") {
            const res = await createOfferItem({
                courseId: null, // Global Offer
                fromDate,
                toDate,
                price: discountPercentage,
                livePrice: liveDiscountPercentage,
                message: message || undefined
            });
            if (res.success) {
                setTimeout(() => setIsDialogOpen(false), 1000);
                fetchOffersList(page, 10);
            }
        } else if (dialogMode === "edit" && selectedOffer) {
            const res = await updateOfferItem(selectedOffer.id, {
                fromDate,
                toDate,
                price: discountPercentage,
                livePrice: liveDiscountPercentage,
                message: message || undefined
            });
            if (res.success) {
                setTimeout(() => setIsDialogOpen(false), 1000);
                fetchOffersList(page, 10);
            }
        }
        setIsSubmitting(false);
    };

    // Handle delete offer
    const handleDeleteClick = (id: string) => {
        clearMessages();
        setOfferToDelete(id);
        setIsDeleteOpen(true);
    };

    const confirmDelete = async () => {
        if (!offerToDelete) return;
        const res = await deleteOfferItem(offerToDelete);
        if (res.success) {
            setIsDeleteOpen(false);
            setOfferToDelete(null);
            fetchOffersList(page, 10);
        }
    };

    const formatDateString = (dateStr: string) => {
        if (!dateStr) return "N/A";
        try {
            return new Date(dateStr).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
            });
        } catch {
            return dateStr;
        }
    };

    const getStatusBadge = (fromDateStr: string, toDateStr: string) => {
        const now = new Date();
        now.setHours(0, 0, 0, 0);
        const start = new Date(fromDateStr);
        start.setHours(0, 0, 0, 0);
        const end = new Date(toDateStr);
        end.setHours(23, 59, 59, 999);

        if (now > end) {
            return (
                <span className="bg-slate-100 border border-slate-200 text-slate-600 px-3 py-1 rounded-full text-xs font-semibold inline-block">
                    Expired
                </span>
            );
        }
        if (now < start) {
            return (
                <span className="bg-amber-50 border border-amber-200 text-amber-600 px-3 py-1 rounded-full text-xs font-semibold inline-block animate-pulse">
                    Scheduled
                </span>
            );
        }
        return (
            <span className="bg-emerald-50 border border-emerald-200 text-emerald-600 px-3 py-1 rounded-full text-xs font-semibold inline-block">
                Active
            </span>
        );
    };

    return (
        <div className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 font-inter">Website-Wide Offer Management</h1>
                    <p className="text-slate-500 text-sm">Configure global discounts and promotional marquee banners for the entire website.</p>
                </div>
                <Button onClick={handleOpenCreate} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl gap-2 cursor-pointer h-11 px-5 shadow-lg shadow-indigo-100 transition-all hover:translate-y-[-1px]">
                    <Plus className="h-4 w-4" />
                    New Global Offer
                </Button>
            </div>

            {/* Active Promotion Status Widget */}
            <Card className="border-none shadow-md bg-gradient-to-r from-indigo-900 to-slate-900 text-white overflow-hidden rounded-2xl relative">
                <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none translate-x-12 translate-y-12">
                    <Percent className="w-64 h-64 text-white" />
                </div>
                <CardContent className="p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
                    <div className="space-y-3">
                        <div className="flex items-center gap-2">
                            <span className="bg-indigo-500/30 border border-indigo-400/40 text-indigo-200 text-xs px-3 py-1 rounded-full font-bold uppercase tracking-wider">
                                Live Engine Status
                            </span>
                            {activeOffer && (
                                <span className="bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-xs px-2.5 py-0.5 rounded-full font-semibold">
                                    Active Now
                                </span>
                            )}
                        </div>
                        {activeOffer ? (
                            <div>
                                <h2 className="text-3xl font-extrabold font-inter tracking-tight flex flex-wrap items-baseline gap-x-4 gap-y-1">
                                    <span>Self-Paced: {activeOffer.price}% OFF</span>
                                    {activeOffer.livePrice !== null && activeOffer.livePrice !== undefined && (
                                        <>
                                            <span className="text-indigo-300 text-lg font-medium">|</span>
                                            <span>Live Online: {activeOffer.livePrice}% OFF</span>
                                        </>
                                    )}
                                </h2>
                                <p className="text-indigo-100/90 text-sm mt-1 max-w-xl font-medium flex items-center gap-2">
                                    <Megaphone className="h-4 w-4 shrink-0 text-indigo-400" />
                                    <span>Message: &ldquo;{activeOffer.message}&rdquo;</span>
                                </p>
                                <p className="text-indigo-200/70 text-xs mt-2 flex items-center gap-1.5">
                                    <Calendar className="h-3.5 w-3.5" />
                                    Valid from {formatDateString(activeOffer.fromDate)} to {formatDateString(activeOffer.toDate)}
                                </p>
                            </div>
                        ) : (
                            <div>
                                <h2 className="text-2xl font-bold font-inter">No active global offer right now</h2>
                                <p className="text-slate-300 text-sm mt-1">Courses are currently sold at their standard list prices.</p>
                            </div>
                        )}
                    </div>
                    {activeOffer && (
                        <div className="flex gap-2 self-stretch md:self-auto justify-end">
                            <Button
                                onClick={() => handleOpenEdit(activeOffer)}
                                className="bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-xl px-4 h-10 font-bold transition-all text-xs cursor-pointer"
                            >
                                <Edit2 className="h-3.5 w-3.5 mr-1.5" />
                                Edit Offer
                            </Button>
                            <Button
                                onClick={() => handleDeleteClick(activeOffer.id)}
                                className="bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-red-200 rounded-xl px-4 h-10 font-bold transition-all text-xs cursor-pointer"
                            >
                                <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                                Disable
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Offers Table */}
            <Card className="border-none shadow-sm overflow-hidden rounded-2xl">
                <CardHeader className="bg-white pb-4 border-b border-slate-50">
                    <CardTitle className="text-lg font-bold font-inter">Global Promotions Queue</CardTitle>
                    <CardDescription className="text-xs">Schedule and track all global promotional campaigns.</CardDescription>
                </CardHeader>
                <CardContent className="p-0 bg-white">
                    {isLoading && adminOffers.length === 0 ? (
                        <div className="flex justify-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader className="bg-slate-50/75 border-b border-slate-100">
                                    <TableRow>
                                        <TableHead className="w-[60px] pl-6">#</TableHead>
                                        <TableHead>Discount Value</TableHead>
                                        <TableHead>Promo Message</TableHead>
                                        <TableHead>Valid From</TableHead>
                                        <TableHead>Valid To</TableHead>
                                        <TableHead>Campaign Status</TableHead>
                                        <TableHead className="text-right pr-6">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {adminOffers.map((offer, index) => (
                                        <TableRow key={offer.id} className="hover:bg-slate-50/50 transition-colors border-b border-slate-100/50">
                                            <TableCell className="font-medium text-slate-400 pl-6">
                                                {(page - 1) * 10 + index + 1}
                                            </TableCell>
                                            <TableCell className="font-bold text-slate-900 font-inter text-sm">
                                                <div className="flex flex-col gap-0.5">
                                                    <span>Self-Paced: {offer.price}% OFF</span>
                                                    {offer.livePrice !== null && offer.livePrice !== undefined ? (
                                                        <span className="text-xs text-indigo-400 font-semibold">Live Online: {offer.livePrice}% OFF</span>
                                                    ) : (
                                                        <span className="text-xs text-slate-450 font-normal">Live Online: N/A</span>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell className="max-w-[280px] truncate">
                                                {offer.message ? (
                                                    <span className="text-slate-700 font-medium text-sm">
                                                        {offer.message}
                                                    </span>
                                                ) : (
                                                    <span className="text-slate-400 text-xs italic">No banner message</span>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-slate-600 text-sm">
                                                {formatDateString(offer.fromDate)}
                                            </TableCell>
                                            <TableCell className="text-slate-600 text-sm">
                                                {formatDateString(offer.toDate)}
                                            </TableCell>
                                            <TableCell>
                                                {getStatusBadge(offer.fromDate, offer.toDate)}
                                            </TableCell>
                                            <TableCell className="text-right pr-6 space-x-1">
                                                <Button
                                                    onClick={() => handleOpenEdit(offer)}
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 text-slate-600 hover:text-indigo-600 rounded-lg cursor-pointer inline-flex items-center justify-center"
                                                >
                                                    <Edit2 className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    onClick={() => handleDeleteClick(offer.id)}
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 text-slate-600 hover:text-red-600 rounded-lg cursor-pointer inline-flex items-center justify-center"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    {adminOffers.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={7} className="text-center py-12 text-slate-400 text-sm">
                                                No scheduled global campaigns found. Create one above to start discounting site-wide.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Pagination */}
            {offersPagination && offersPagination.totalPages > 1 && (
                <div className="flex items-center justify-between bg-white px-6 py-4 rounded-2xl border border-slate-100 shadow-sm">
                    <div className="text-sm text-slate-500">
                        Showing page <span className="font-semibold text-slate-900">{page}</span> of <span className="font-semibold text-slate-900">{offersPagination.totalPages}</span>
                    </div>
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={page <= 1 || isLoading}
                            onClick={() => setPage(page - 1)}
                            className="rounded-xl px-4 font-bold cursor-pointer"
                        >
                            Previous
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={page >= offersPagination.totalPages || isLoading}
                            onClick={() => setPage(page + 1)}
                            className="rounded-xl px-4 font-bold cursor-pointer"
                        >
                            Next
                        </Button>
                    </div>
                </div>
            )}

            {/* Create/Edit Modal */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="max-w-md w-[90vw] rounded-2xl bg-white p-6 border-none shadow-2xl">
                    <DialogHeader>
                        <DialogTitle className="text-lg font-bold text-slate-900 font-inter flex items-center gap-2">
                            <Tag className="h-5 w-5 text-indigo-600" />
                            {dialogMode === "create" ? "Configure Global Offer" : "Edit Global Promotion"}
                        </DialogTitle>
                        <DialogDescription className="text-slate-500 text-xs mt-1">
                            Set up website-wide discounts and configure the global promo banner.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="price" className="text-xs font-bold text-slate-700 flex items-center gap-1">
                                    Self-Paced Discount (%)
                                </Label>
                                <div className="relative">
                                    <Input
                                        id="price"
                                        type="number"
                                        min="1"
                                        max="100"
                                        placeholder="20"
                                        value={price}
                                        onChange={(e) => setPrice(e.target.value)}
                                        required
                                        className="h-11 border-slate-200 rounded-xl text-sm pr-10 font-bold focus:ring-indigo-500 focus:border-indigo-500"
                                    />
                                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">
                                        %
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="livePrice" className="text-xs font-bold text-slate-700 flex items-center gap-1">
                                    Live Price Discount (%)
                                </Label>
                                <div className="relative">
                                    <Input
                                        id="livePrice"
                                        type="number"
                                        min="1"
                                        max="100"
                                        placeholder="25"
                                        value={livePrice}
                                        onChange={(e) => setLivePrice(e.target.value)}
                                        className="h-11 border-slate-200 rounded-xl text-sm pr-10 font-bold focus:ring-indigo-500 focus:border-indigo-500"
                                    />
                                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">
                                        %
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="fromDate" className="text-xs font-bold text-slate-700 flex items-center gap-1">
                                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                                    Start Date
                                </Label>
                                <Input
                                    id="fromDate"
                                    type="date"
                                    value={fromDate}
                                    onChange={(e) => setFromDate(e.target.value)}
                                    required
                                    className="h-11 border-slate-200 rounded-xl text-sm focus:ring-indigo-500 focus:border-indigo-500"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="toDate" className="text-xs font-bold text-slate-700 flex items-center gap-1">
                                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                                    End Date
                                </Label>
                                <Input
                                    id="toDate"
                                    type="date"
                                    value={toDate}
                                    onChange={(e) => setToDate(e.target.value)}
                                    required
                                    className="h-11 border-slate-200 rounded-xl text-sm focus:ring-indigo-500 focus:border-indigo-500"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="message" className="text-xs font-bold text-slate-700 flex items-center gap-1">
                                Promo Banner Message
                            </Label>
                            <Input
                                id="message"
                                placeholder="E.g., Mega Monsoon Sale - Flat 20% OFF Site-Wide!"
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                className="h-11 border-slate-200 rounded-xl text-sm focus:ring-indigo-500 focus:border-indigo-500"
                            />
                        </div>

                        {(localError || error) && (
                            <div className="bg-red-50 border border-red-200 text-red-600 rounded-xl p-3 flex items-center gap-2 text-xs font-medium">
                                <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
                                <span>{localError || error}</span>
                            </div>
                        )}
                        {successMessage && (
                            <div className="bg-emerald-50 border border-emerald-200 text-emerald-600 rounded-xl p-3 flex items-center gap-2 text-xs font-medium">
                                <AlertCircle className="h-4 w-4 shrink-0 text-emerald-500" />
                                <span>{successMessage}</span>
                            </div>
                        )}

                        <DialogFooter className="pt-4 border-t border-slate-100 flex gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsDialogOpen(false)}
                                className="rounded-xl h-11 px-5 border-slate-200 text-slate-700 font-bold cursor-pointer"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={isLoading || isSubmitting}
                                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl h-11 px-5 shadow-lg shadow-indigo-100 flex items-center justify-center gap-2 cursor-pointer"
                            >
                                {(isLoading || isSubmitting) && <Loader2 className="h-4 w-4 animate-spin" />}
                                {dialogMode === "create" ? "Schedule Offer" : "Save Changes"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Modal */}
            <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
                <DialogContent className="max-w-sm w-[90vw] rounded-2xl bg-white p-6 border-none shadow-2xl">
                    <DialogHeader>
                        <DialogTitle className="text-lg font-bold text-slate-900 font-inter">Disable Global Promotion</DialogTitle>
                        <DialogDescription className="text-slate-500 text-xs mt-1">
                            Are you sure you want to delete this global campaign? All courses will return to standard pricing.
                        </DialogDescription>
                    </DialogHeader>

                    {error && (
                        <div className="bg-red-50 border border-red-200 text-red-600 rounded-xl p-3 flex items-center gap-2 text-xs font-medium mt-2">
                            <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
                            <span>{error}</span>
                        </div>
                    )}

                    <DialogFooter className="pt-4 border-t border-slate-100 flex gap-2 mt-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsDeleteOpen(false)}
                            className="rounded-xl h-11 px-5 border-slate-200 text-slate-700 font-bold flex-1 cursor-pointer"
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={confirmDelete}
                            disabled={isLoading}
                            className="bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl h-11 px-5 flex items-center justify-center gap-2 flex-1 cursor-pointer"
                        >
                            {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                            Delete
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
