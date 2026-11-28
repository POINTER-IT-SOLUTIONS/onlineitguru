"use client";

import { useEffect, useState } from "react";
import { useAdminStore } from "@/store/adminStore";
import {
    Plus, Search, Edit2, Trash2, RefreshCw, Link2,
    Check, X, Star, Calendar, MessageSquare, AlertCircle, ExternalLink, Loader2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { CreateLinkedinReviewData, LinkedinReviewItem } from "@/lib/admin-types";
import { uploadFileToS3 } from "@/lib/admin-api";

export default function LinkedinReviewManagement() {
    const {
        adminLinkedinReviews,
        linkedinReviewsPagination,
        isLoading,
        error,
        successMessage,
        fetchLinkedinReviews,
        createLinkedinReviewItem,
        updateLinkedinReviewItem,
        deleteLinkedinReviewItem,
        getLinkedinSyncUrl,
        syncLinkedinReviews,
        clearMessages
    } = useAdminStore();

    // Filters and Pagination
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<string>("all");
    const [page, setPage] = useState(1);

    // Modal state
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<LinkedinReviewItem | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        setUploadError(null);

        try {
            const url = await uploadFileToS3(file, "reviews");
            setReviewerAvatarUrl(url);
        } catch (err: any) {
            console.error("S3 upload failed:", err);
            setUploadError(err.message || "Failed to upload image. Please try again.");
        } finally {
            setIsUploading(false);
        }
    };

    // Form Fields
    const [reviewerName, setReviewerName] = useState("");
    const [reviewerHeadline, setReviewerHeadline] = useState("");
    const [reviewerProfileUrl, setReviewerProfileUrl] = useState("");
    const [reviewerAvatarUrl, setReviewerAvatarUrl] = useState("");
    const [reviewText, setReviewText] = useState("");
    const [rating, setRating] = useState("5");
    const [reviewUrl, setReviewUrl] = useState("");
    const [postedAt, setPostedAt] = useState("");
    const [status, setStatus] = useState<"active" | "draft" | "inactive">("active");
    const [isFeatured, setIsFeatured] = useState(false);
    const [position, setPosition] = useState("0");

    useEffect(() => {
        fetchLinkedinReviews(
            page,
            10,
            search || undefined,
            statusFilter === "all" ? undefined : statusFilter
        );
    }, [page, search, statusFilter]);

    useEffect(() => {
        if (successMessage || error) {
            const timer = setTimeout(() => clearMessages(), 4000);
            return () => clearTimeout(timer);
        }
    }, [successMessage, error]);

    const openCreateModal = () => {
        setEditingItem(null);
        setReviewerName("");
        setReviewerHeadline("");
        setReviewerProfileUrl("");
        setReviewerAvatarUrl("");
        setReviewText("");
        setRating("5");
        setReviewUrl("");
        setPostedAt(new Date().toISOString().split('T')[0]);
        setStatus("active");
        setIsFeatured(false);
        setPosition("0");
        setIsFormOpen(true);
    };

    const openEditModal = (item: LinkedinReviewItem) => {
        setEditingItem(item);
        setReviewerName(item.reviewerName);
        setReviewerHeadline(item.reviewerHeadline || "");
        setReviewerProfileUrl(item.reviewerProfileUrl || "");
        setReviewerAvatarUrl(item.reviewerAvatarUrl || "");
        setReviewText(item.reviewText);
        setRating(String(item.rating || 5));
        setReviewUrl(item.reviewUrl || "");
        setPostedAt(item.postedAt ? new Date(item.postedAt).toISOString().split('T')[0] : "");
        setStatus(item.status);
        setIsFeatured(item.isFeatured);
        setPosition(String(item.position || 0));
        setIsFormOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        const payload: CreateLinkedinReviewData = {
            reviewerName,
            reviewerHeadline: reviewerHeadline || undefined,
            reviewerProfileUrl: reviewerProfileUrl || undefined,
            reviewerAvatarUrl: reviewerAvatarUrl || undefined,
            reviewText,
            rating: Number(rating) || undefined,
            reviewUrl: reviewUrl || undefined,
            postedAt: postedAt ? new Date(postedAt).toISOString() : undefined,
            status,
            isFeatured,
            position: Number(position) || 0
        };

        let result;
        if (editingItem) {
            result = await updateLinkedinReviewItem(editingItem.id, payload);
        } else {
            result = await createLinkedinReviewItem(payload);
        }

        if (result.success) {
            setIsFormOpen(false);
            fetchLinkedinReviews(page, 10, search || undefined, statusFilter === "all" ? undefined : statusFilter);
        }
    };

    const handleDelete = async (id: string) => {
        if (confirm("Are you sure you want to delete this LinkedIn review?")) {
            const result = await deleteLinkedinReviewItem(id);
            if (result.success) {
                fetchLinkedinReviews(page, 10, search || undefined, statusFilter === "all" ? undefined : statusFilter);
            }
        }
    };

    const handleSync = async () => {
        await syncLinkedinReviews();
        fetchLinkedinReviews(page, 10, search || undefined, statusFilter === "all" ? undefined : statusFilter);
    };

    const handleConnectOrg = async () => {
        const url = await getLinkedinSyncUrl();
        if (url) {
            window.open(url, "_blank");
        } else {
            alert("Could not retrieve LinkedIn authorization URL. Check server env config.");
        }
    };

    return (
        <div className="space-y-6">
            {/* Header section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 font-inter">
                        LinkedIn Reviews
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Manage LinkedIn organization reviews, sync posts, or add manual testimonials.
                    </p>
                </div>

                <div className="flex flex-wrap gap-2.5">
                    <Button
                        onClick={handleConnectOrg}
                        variant="outline"
                        className="gap-2 border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                        disabled={isLoading}
                    >
                        <Link2 className="w-4 h-4" /> Link LinkedIn Org Page
                    </Button>
                    <Button
                        onClick={handleSync}
                        variant="outline"
                        className="gap-2 border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                        disabled={isLoading}
                    >
                        <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} /> Sync Posts
                    </Button>
                    <Button onClick={openCreateModal} className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white">
                        <Plus className="w-4 h-4" /> Add Review
                    </Button>
                </div>
            </div>

            {/* Notification Messages */}
            {successMessage && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-4 flex items-center gap-3 text-sm">
                    <Check className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                    <span>{successMessage}</span>
                </div>
            )}
            {error && (
                <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-4 flex items-center gap-3 text-sm">
                    <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                    <span>{error}</span>
                </div>
            )}

            {/* Search and Filters */}
            <div className="flex flex-col sm:flex-row gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <Input
                        placeholder="Search reviewer name or text..."
                        value={search}
                        onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                        className="pl-9 bg-slate-50"
                    />
                </div>
                <div className="w-48">
                    <Select
                        value={statusFilter}
                        onValueChange={(val) => { setStatusFilter(val); setPage(1); }}
                    >
                        <SelectTrigger className="bg-slate-50">
                            <SelectValue placeholder="Filter by status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Statuses</SelectItem>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="draft">Draft</SelectItem>
                            <SelectItem value="inactive">Inactive</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {/* Data Grid Table */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50/75 border-b border-slate-200 text-slate-500 font-bold text-xs uppercase tracking-wider">
                                <th className="p-4 pl-6">Reviewer</th>
                                <th className="p-4">Review Details</th>
                                <th className="p-4 text-center">Rating</th>
                                <th className="p-4 text-center">Status</th>
                                <th className="p-4 text-center">Featured</th>
                                <th className="p-4 pr-6 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                            {adminLinkedinReviews.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="p-12 text-center text-slate-400">
                                        <MessageSquare className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                                        <p className="font-semibold">No LinkedIn reviews found</p>
                                        <p className="text-xs text-slate-400 mt-1">Add a manual review or sync posts from your linked page.</p>
                                    </td>
                                </tr>
                            ) : (
                                adminLinkedinReviews.map((item) => (
                                    <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                                        {/* Reviewer Details */}
                                        <td className="p-4 pl-6">
                                            <div className="flex items-center gap-3">
                                                {item.reviewerAvatarUrl ? (
                                                    <img
                                                        src={item.reviewerAvatarUrl}
                                                        alt={item.reviewerName}
                                                        className="w-10 h-10 rounded-full object-cover border border-slate-200"
                                                    />
                                                ) : (
                                                    <div className="w-10 h-10 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center font-bold text-indigo-600 uppercase">
                                                        {item.reviewerName[0]}
                                                    </div>
                                                )}
                                                <div className="min-w-0">
                                                    <p className="font-bold text-slate-900 truncate">{item.reviewerName}</p>
                                                    <p className="text-xs text-slate-500 truncate max-w-[150px]">
                                                        {item.reviewerHeadline || "No headline"}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>

                                        {/* Review text & meta */}
                                        <td className="p-4 max-w-sm">
                                            <p className="text-slate-700 line-clamp-2 leading-relaxed">
                                                {item.reviewText}
                                            </p>
                                            <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-400">
                                                <span className="flex items-center gap-1">
                                                    <Calendar className="w-3.5 h-3.5" />
                                                    {item.postedAt ? new Date(item.postedAt).toLocaleDateString() : "No Date"}
                                                </span>
                                                {item.reviewUrl && (
                                                    <a
                                                        href={item.reviewUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="flex items-center gap-1 text-indigo-600 hover:underline"
                                                    >
                                                        Original Post <ExternalLink className="w-3 h-3" />
                                                    </a>
                                                )}
                                            </div>
                                        </td>

                                        {/* Rating */}
                                        <td className="p-4 text-center">
                                            <div className="flex items-center justify-center gap-1">
                                                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                                                <span className="font-bold text-slate-800">{item.rating || 5}</span>
                                            </div>
                                        </td>

                                        {/* Status Badge */}
                                        <td className="p-4 text-center">
                                            <Badge className={`uppercase tracking-wider text-[9px] font-black px-2 py-0.5 rounded ${item.status === "active" ? "bg-emerald-50 border-emerald-200 text-emerald-700" :
                                                item.status === "draft" ? "bg-amber-50 border-amber-200 text-amber-700" :
                                                    "bg-slate-50 border-slate-200 text-slate-700"
                                                }`}>
                                                {item.status}
                                            </Badge>
                                        </td>

                                        {/* Featured Check */}
                                        <td className="p-4 text-center">
                                            <div className="flex items-center justify-center">
                                                {item.isFeatured ? (
                                                    <Badge className="bg-purple-50 text-purple-700 border-purple-200 text-[9px] uppercase font-black px-2 py-0.5 rounded">
                                                        Yes
                                                    </Badge>
                                                ) : (
                                                    <span className="text-slate-400 text-xs">-</span>
                                                )}
                                            </div>
                                        </td>

                                        {/* Actions */}
                                        <td className="p-4 pr-6 text-right">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <Button
                                                    onClick={() => openEditModal(item)}
                                                    variant="ghost"
                                                    size="icon"
                                                    className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-600"
                                                >
                                                    <Edit2 className="w-4 h-4" />
                                                </Button>
                                                <Button
                                                    onClick={() => handleDelete(item.id)}
                                                    variant="ghost"
                                                    size="icon"
                                                    className="w-8 h-8 rounded-lg hover:bg-red-50 text-red-600"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {linkedinReviewsPagination && linkedinReviewsPagination.totalPages > 1 && (
                    <div className="bg-slate-50 px-6 py-4 flex items-center justify-between border-t border-slate-200 text-sm">
                        <span className="text-slate-500 font-medium">
                            Page {linkedinReviewsPagination.page} of {linkedinReviewsPagination.totalPages}
                        </span>
                        <div className="flex gap-2">
                            <Button
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                disabled={linkedinReviewsPagination.page === 1}
                                variant="outline"
                                size="sm"
                            >
                                Previous
                            </Button>
                            <Button
                                onClick={() => setPage(p => Math.min(linkedinReviewsPagination.totalPages, p + 1))}
                                disabled={linkedinReviewsPagination.page === linkedinReviewsPagination.totalPages}
                                variant="outline"
                                size="sm"
                            >
                                Next
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            {/* Create / Edit Dialog Form */}
            <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                <DialogContent className="max-w-xl bg-white border-0 shadow-2xl rounded-2xl p-6 overflow-hidden">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-bold font-inter text-slate-900">
                            {editingItem ? "Edit LinkedIn Review" : "Create LinkedIn Review"}
                        </DialogTitle>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4 py-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="reviewerName">Reviewer Name</Label>
                                <Input
                                    id="reviewerName"
                                    value={reviewerName}
                                    onChange={(e) => setReviewerName(e.target.value)}
                                    placeholder="Jane Doe"
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="reviewerHeadline">Headline / Job Title</Label>
                                <Input
                                    id="reviewerHeadline"
                                    value={reviewerHeadline}
                                    onChange={(e) => setReviewerHeadline(e.target.value)}
                                    placeholder="Software Engineer at Acme Corp"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="reviewerProfileUrl">LinkedIn Profile URL</Label>
                                <Input
                                    id="reviewerProfileUrl"
                                    type="url"
                                    value={reviewerProfileUrl}
                                    onChange={(e) => setReviewerProfileUrl(e.target.value)}
                                    placeholder="https://linkedin.com/in/..."
                                />
                            </div>
                            <div className="space-y-1.5 flex flex-col justify-end">
                                <Label htmlFor="reviewerAvatarUrl">Avatar Image</Label>
                                <input
                                    id="reviewer-avatar-file"
                                    type="file"
                                    accept="image/*"
                                    onChange={handleImageUpload}
                                    style={{ display: 'none' }}
                                    disabled={isUploading}
                                />
                                <div className="flex gap-2 items-center">
                                    <Input
                                        id="reviewerAvatarUrl"
                                        type="url"
                                        value={reviewerAvatarUrl}
                                        onChange={(e) => setReviewerAvatarUrl(e.target.value)}
                                        placeholder="https://..."
                                        className="flex-1"
                                    />
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={isUploading}
                                        onClick={() => document.getElementById('reviewer-avatar-file')?.click()}
                                        className="h-10 text-xs px-2 cursor-pointer shrink-0 border-indigo-200 text-indigo-600 hover:bg-indigo-50"
                                    >
                                        {isUploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Upload S3"}
                                    </Button>
                                    {reviewerAvatarUrl && (
                                        <div className="h-10 w-10 rounded-full border border-slate-200 overflow-hidden bg-slate-50 flex-shrink-0 flex items-center justify-center">
                                            <img src={reviewerAvatarUrl} alt="Preview" className="h-full w-full object-cover" />
                                        </div>
                                    )}
                                </div>
                                {uploadError && (
                                    <p className="text-[10px] text-red-500 font-medium">{uploadError}</p>
                                )}
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="reviewText">Review Text</Label>
                            <Textarea
                                id="reviewText"
                                value={reviewText}
                                onChange={(e) => setReviewText(e.target.value)}
                                placeholder="Add the testimonial/review content..."
                                rows={4}
                                required
                            />
                        </div>

                        <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="rating">Rating (1-5)</Label>
                                <Select value={rating} onValueChange={setRating}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Rating" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="5">5 Stars</SelectItem>
                                        <SelectItem value="4">4 Stars</SelectItem>
                                        <SelectItem value="3">3 Stars</SelectItem>
                                        <SelectItem value="2">2 Stars</SelectItem>
                                        <SelectItem value="1">1 Star</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="status">Status</Label>
                                <Select value={status} onValueChange={(val: any) => setStatus(val)}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="active">Active</SelectItem>
                                        <SelectItem value="draft">Draft</SelectItem>
                                        <SelectItem value="inactive">Inactive</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="postedAt">Posted Date</Label>
                                <Input
                                    id="postedAt"
                                    type="date"
                                    value={postedAt}
                                    onChange={(e) => setPostedAt(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="reviewUrl">Post/Review URL</Label>
                                <Input
                                    id="reviewUrl"
                                    type="url"
                                    value={reviewUrl}
                                    onChange={(e) => setReviewUrl(e.target.value)}
                                    placeholder="https://linkedin.com/posts/..."
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="position">Display Position</Label>
                                <Input
                                    id="position"
                                    type="number"
                                    value={position}
                                    onChange={(e) => setPosition(e.target.value)}
                                    placeholder="0"
                                />
                            </div>
                        </div>

                        <div className="flex items-center gap-2.5 pt-2">
                            <input
                                id="isFeatured"
                                type="checkbox"
                                checked={isFeatured}
                                onChange={(e) => setIsFeatured(e.target.checked)}
                                className="w-4.5 h-4.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                            />
                            <Label htmlFor="isFeatured" className="cursor-pointer font-bold select-none text-slate-800">
                                Feature this review on homepage
                            </Label>
                        </div>

                        <DialogFooter className="pt-6 gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsFormOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold">
                                {editingItem ? "Save Changes" : "Create Review"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
