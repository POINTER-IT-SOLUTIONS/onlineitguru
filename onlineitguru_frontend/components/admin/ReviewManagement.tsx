"use client";

import { MessageSquare, Loader2, Star, ChevronLeft, ChevronRight, Calendar, User, Plus, Edit, Trash2, ArrowLeft, CheckCircle, XCircle, ChevronDown, Search, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
    Table, 
    TableBody, 
    TableCell, 
    TableHead, 
    TableHeader, 
    TableRow 
} from "@/components/ui/table";
import { useAdminStore } from "@/store/adminStore";
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export default function ReviewManagement() {
    const { 
        adminReviews, 
        reviewPagination, 
        fetchReviews, 
        createReviewItem, 
        updateReviewItem, 
        deleteReviewItem, 
        adminCourses,
        fetchAllCourses,
        adminUsers,
        fetchUsersList,
        isLoading 
    } = useAdminStore();

    const [viewState, setViewState] = useState<'list' | 'create' | 'edit'>('list');
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [selectedReview, setSelectedReview] = useState<any>(null);
    const [isSaving, setIsSaving] = useState(false);

    const [formData, setFormData] = useState({
        courseId: "",
        userId: "",
        userName: "",
        rating: 5,
        review: "",
        status: "approved"
    });

    const [searchQuery, setSearchQuery] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [page, setPage] = useState(1);

    // Debounce search query
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchQuery);
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    useEffect(() => {
        fetchReviews(page, 12, debouncedSearch, true);
    }, [fetchReviews, page, debouncedSearch]);

    useEffect(() => {
        if (!adminCourses || adminCourses.length === 0) {
            fetchAllCourses();
        }
        if (!adminUsers || adminUsers.length === 0) {
            fetchUsersList(1, 50);
        }
    }, [fetchAllCourses, fetchUsersList, adminCourses, adminUsers]);

    const handlePageChange = (newPage: number) => {
        if (newPage < 1) return;
        setPage(newPage);
    };

    const handleOpenCreate = () => {
        setFormData({
            courseId: adminCourses?.[0]?.id || "",
            userId: adminUsers?.[0]?.id || "",
            userName: adminUsers?.[0]?.name || adminUsers?.[0]?.firstName || "",
            rating: 5,
            review: "",
            status: "approved"
        });
        setViewState('create');
        setIsFormOpen(true);
    };

    const handleOpenEdit = (review: any) => {
        setSelectedReview(review);
        setFormData({
            courseId: review.courseId || "",
            userId: review.userId || "",
            userName: review.userName || "",
            rating: Number(review.rating) || 5,
            review: review.review || "",
            status: review.status || "approved"
        });
        setViewState('edit');
        setIsFormOpen(true);
    };

    const handleOpenDelete = (review: any) => {
        setSelectedReview(review);
        setIsDeleteModalOpen(true);
    };

    const handleCloseForm = () => {
        setIsFormOpen(false);
        setViewState('list');
    };

    const handleCreate = async () => {
        if (!formData.courseId) {
            alert("Please provide or select a Course ID");
            return;
        }
        setIsSaving(true);
        const res = await createReviewItem({
            ...formData,
            userId: formData.userId || "000fb070-5259-4fdb-b671-18315dcd8f83",
            rating: Number(formData.rating)
        });
        setIsSaving(false);
        if (res.success) {
            handleCloseForm();
            fetchReviews(page, 12, debouncedSearch, true);
        } else {
            alert(res.message);
        }
    };

    const handleEdit = async () => {
        if (!selectedReview) return;
        if (!formData.courseId) {
            alert("Please provide or select a Course ID");
            return;
        }
        setIsSaving(true);
        const res = await updateReviewItem(selectedReview.id, {
            ...formData,
            userId: formData.userId || selectedReview.userId || "000fb070-5259-4fdb-b671-18315dcd8f83",
            rating: Number(formData.rating)
        });
        setIsSaving(false);
        if (res.success) {
            handleCloseForm();
            fetchReviews(page, 12, debouncedSearch, true);
        } else {
            alert(res.message);
        }
    };

    const handleDelete = async () => {
        if (!selectedReview) return;
        setIsSaving(true);
        const res = await deleteReviewItem(selectedReview.id);
        setIsSaving(false);
        if (res.success) {
            setIsDeleteModalOpen(false);
            fetchReviews(page, 12, debouncedSearch, true);
        } else {
            alert(res.message);
        }
    };

    const handleToggleStatus = async (id: string, newStatus: string) => {
        setIsSaving(true);
        const res = await updateReviewItem(id, { status: newStatus });
        setIsSaving(false);
        if (res.success) {
            fetchReviews(page, 12, debouncedSearch, true);
        } else {
            alert(res.message || "Failed to update review status");
        }
    };



    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Student Reviews</h1>
                    <p className="text-slate-500">Monitor and manage course feedback from your learners.</p>
                </div>
                <Button onClick={handleOpenCreate} className="bg-indigo-600 hover:bg-indigo-700 gap-2">
                    <Plus className="h-4 w-4" />
                    Add Review
                </Button>
            </div>

            <Card className="border-none shadow-sm">
                <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <CardTitle>All Reviews</CardTitle>
                        <CardDescription>A complete list of course ratings and written feedback.</CardDescription>
                    </div>
                    {/* Search Bar */}
                    <div className="relative w-full sm:w-72">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <Input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search reviews..."
                            className="pl-10 pr-9 h-10 border-slate-200 focus-visible:ring-indigo-500 rounded-xl bg-white text-sm"
                        />
                        {searchQuery && (
                            <button
                                onClick={() => setSearchQuery("")}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        )}
                    </div>
                </CardHeader>
                <CardContent>
                    {isLoading && !isSaving ? (
                        <div className="flex justify-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                        </div>
                    ) : (
                        <>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-12 font-bold text-slate-700">#</TableHead>
                                        <TableHead className="font-bold text-slate-700">course</TableHead>
                                        <TableHead className="font-bold text-slate-700">student</TableHead>
                                        <TableHead className="font-bold text-slate-700">rating</TableHead>
                                        <TableHead className="font-bold text-slate-700 w-[300px]">review</TableHead>
                                        <TableHead className="font-bold text-slate-700 text-center">status</TableHead>
                                        <TableHead className="font-bold text-slate-700 text-right">actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {adminReviews.map((review, index) => (
                                        <TableRow key={review.id}>
                                            <TableCell className="font-bold text-slate-600">
                                                {reviewPagination ? (reviewPagination.page - 1) * 12 + index + 1 : index + 1}
                                            </TableCell>
                                            <TableCell className="font-medium text-slate-900 max-w-[200px] truncate">
                                                {review.courseTitle || review.courseSlug || <span className="font-mono text-xs text-slate-400">{review.courseId}</span>}
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex flex-col">
                                                    <span className="font-bold text-slate-900 truncate max-w-[150px]">{review.userName || review.user?.name || review.user?.firstName || "Anonymous"}</span>
                                                    <span className="text-xs text-slate-500 truncate max-w-[180px]">
                                                        {adminUsers?.find((u: any) => u.id === review.userId)?.email || review.user?.email || review.userEmail || review.email || "-"}
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-1 text-amber-500">
                                                    {[...Array(5)].map((_, i) => (
                                                        <Star 
                                                            key={i} 
                                                            className={`h-3 w-3 ${i < Math.floor(Number(review.rating) || 5) ? 'fill-current' : 'text-slate-200'}`} 
                                                        />
                                                    ))}
                                                    <span className="ml-1 text-xs font-bold text-slate-700">{Number(review.rating || 5).toFixed(1)}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-sm text-slate-600 italic max-w-[300px] truncate" title={review.review}>
                                                "{review.review}"
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex flex-col items-center gap-1.5 justify-center">
                                                    {(() => {
                                                        const s = (review.status || 'pending').toLowerCase();
                                                        if (s === 'approved') {
                                                            return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Approved</span>;
                                                        }
                                                        if (s === 'rejected') {
                                                            return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">Rejected</span>;
                                                        }
                                                        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">Pending</span>;
                                                    })()}
                                                    <div className="flex items-center gap-1">
                                                        <button 
                                                            onClick={() => handleToggleStatus(review.id, 'approved')}
                                                            title="Set Approved"
                                                            className={`p-1 rounded-full transition-colors ${(review.status || '').toLowerCase() === 'approved' ? 'text-green-600 bg-green-50 font-bold ring-2 ring-green-600/20' : 'text-slate-300 hover:text-green-600'}`}
                                                        >
                                                            <CheckCircle className="h-4 w-4" />
                                                        </button>
                                                        <button 
                                                            onClick={() => handleToggleStatus(review.id, 'rejected')}
                                                            title="Set Rejected"
                                                            className={`p-1 rounded-full transition-colors ${(review.status || '').toLowerCase() === 'rejected' ? 'text-red-600 bg-red-50 font-bold ring-2 ring-red-600/20' : 'text-slate-300 hover:text-red-600'}`}
                                                        >
                                                            <XCircle className="h-4 w-4" />
                                                        </button>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex items-center justify-end gap-1">
                                                    <Button onClick={() => handleOpenEdit(review)} variant="ghost" size="sm" className="text-indigo-600 hover:bg-indigo-50">
                                                        <Edit className="h-4 w-4" />
                                                    </Button>
                                                    <Button onClick={() => handleOpenDelete(review)} variant="ghost" size="sm" className="text-red-600 hover:text-red-700 hover:bg-red-50">
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    {adminReviews.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={7} className="text-center py-12 text-slate-500">
                                                {debouncedSearch ? `No reviews matching "${debouncedSearch}" found.` : "No reviews found."}
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>

                            {/* Pagination Controls */}
                            {reviewPagination && reviewPagination.totalPages > 1 && (
                                <div className="flex items-center justify-between mt-6 pt-6 border-t border-slate-100">
                                    <p className="text-sm text-slate-500">
                                        Showing page <span className="font-bold text-slate-900">{page}</span> of <span className="font-bold text-slate-900">{reviewPagination.totalPages}</span>
                                    </p>
                                    <div className="flex gap-2">
                                        <Button 
                                            variant="outline" 
                                            size="sm" 
                                            onClick={() => handlePageChange(page - 1)}
                                            disabled={page === 1}
                                            className="gap-1"
                                        >
                                            <ChevronLeft className="h-4 w-4" />
                                            Previous
                                        </Button>
                                        <Button 
                                            variant="outline" 
                                            size="sm" 
                                            onClick={() => handlePageChange(page + 1)}
                                            disabled={page === reviewPagination.totalPages}
                                            className="gap-1"
                                        >
                                            Next
                                            <ChevronRight className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </CardContent>
            </Card>

            {/* Create/Edit Modal Dialog */}
            <Dialog open={isFormOpen} onOpenChange={(open) => { if(!open) handleCloseForm(); }}>
                <DialogContent className="!max-w-none w-3/4 h-[92vh] max-h-[92vh] overflow-hidden flex flex-col rounded-2xl">
                    <DialogHeader className="flex-shrink-0">
                        <DialogTitle className="text-xl font-bold text-slate-900">
                            {viewState === 'create' ? 'Add Student Review' : 'Edit Review'}
                        </DialogTitle>
                        <DialogDescription className="text-slate-500 text-xs">
                            {viewState === 'create' ? 'Manually insert feedback from a student.' : 'Modify rating, written feedback, or status.'}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="flex-1 overflow-auto py-4 space-y-6">
                        <div className="grid md:grid-cols-2 gap-6">
                            {/* Course Selection */}
                            <div className="grid gap-2 col-span-2">
                                <Label className="font-semibold text-slate-700">Course</Label>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button 
                                            variant="outline" 
                                            className="w-full h-11 justify-between font-normal text-left px-3 border-input bg-background hover:bg-slate-50"
                                        >
                                            <span className="truncate">
                                                {formData.courseId 
                                                    ? (adminCourses.find((c: any) => c.id === formData.courseId)?.title || selectedReview?.courseTitle || `Selected ID: ${formData.courseId}`)
                                                    : "-- Select a Course --"}
                                            </span>
                                            <ChevronDown className="h-4 w-4 opacity-50 shrink-0 ml-2" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent className="w-[--radix-dropdown-menu-trigger-width] max-h-60 overflow-y-auto">
                                        {adminCourses.map((c: any) => (
                                            <DropdownMenuItem 
                                                key={c.id} 
                                                onClick={() => setFormData({ ...formData, courseId: c.id })}
                                                className="cursor-pointer py-2"
                                            >
                                                <span className="truncate">{c.title} {c.slug ? `(${c.slug})` : ''}</span>
                                            </DropdownMenuItem>
                                        ))}
                                        {formData.courseId && !adminCourses?.some((c: any) => c.id === formData.courseId) && (
                                            <DropdownMenuItem 
                                                onClick={() => {}}
                                                className="cursor-pointer py-2 font-bold text-indigo-600"
                                            >
                                                <span className="truncate">
                                                    {selectedReview?.courseTitle || selectedReview?.courseSlug || `Selected Course ID: ${formData.courseId}`}
                                                </span>
                                            </DropdownMenuItem>
                                        )}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>

                            {/* Student / Reviewer Username */}
                            <div className="grid gap-2 col-span-2">
                                <Label htmlFor="userName" className="font-semibold text-slate-700">Student Username / Name</Label>
                                <Input 
                                    id="userName" 
                                    className="h-11" 
                                    value={formData.userName} 
                                    onChange={(e) => setFormData({ ...formData, userName: e.target.value })} 
                                    placeholder="e.g. Rahul" 
                                    required
                                />
                            </div>

                            {/* Rating */}
                            <div className="grid gap-2 col-span-2 md:col-span-1 w-full">
                                <Label className="font-semibold text-slate-700">Rating Stars</Label>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button 
                                            variant="outline" 
                                            className="w-full h-11 justify-between font-normal text-left px-3 border-input bg-background hover:bg-slate-50"
                                        >
                                            <span>
                                                ⭐ {formData.rating || 5} ({(formData.rating || 5)} {(formData.rating || 5) === 1 ? "Star" : "Stars"})
                                            </span>
                                            <ChevronDown className="h-4 w-4 opacity-50 shrink-0 ml-2" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent className="w-[--radix-dropdown-menu-trigger-width]">
                                        {[5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1].map((stars) => (
                                            <DropdownMenuItem 
                                                key={stars} 
                                                onClick={() => setFormData({ ...formData, rating: stars })}
                                                className="cursor-pointer py-2 font-medium"
                                            >
                                                ⭐ {stars} ({stars} {stars === 1 ? "Star" : "Stars"})
                                            </DropdownMenuItem>
                                        ))}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>

                            {/* Status */}
                            <div className="grid gap-2 col-span-2 md:col-span-1 w-full">
                                <Label className="font-semibold text-slate-700">Status</Label>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button 
                                            variant="outline" 
                                            className="w-full h-11 justify-between font-normal text-left px-3 border-input bg-background hover:bg-slate-50"
                                        >
                                            <span className="capitalize">
                                                {formData.status || "approved"}
                                            </span>
                                            <ChevronDown className="h-4 w-4 opacity-50 shrink-0 ml-2" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent className="w-[--radix-dropdown-menu-trigger-width]">
                                        {["approved", "pending", "rejected"].map((statusOption) => (
                                            <DropdownMenuItem 
                                                key={statusOption} 
                                                onClick={() => setFormData({ ...formData, status: statusOption })}
                                                className="cursor-pointer py-2 capitalize"
                                            >
                                                {statusOption}
                                            </DropdownMenuItem>
                                        ))}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>

                            {/* Review Content */}
                            <div className="grid gap-2 col-span-2">
                                <Label htmlFor="review" className="font-semibold text-slate-700">Review Message</Label>
                                <Textarea 
                                    id="review" 
                                    className="min-h-[120px] p-4 bg-slate-50 leading-relaxed text-sm" 
                                    value={formData.review} 
                                    onChange={(e) => setFormData({ ...formData, review: e.target.value })} 
                                    placeholder="Write review commentary here..." 
                                />
                            </div>
                        </div>
                    </div>

                    <div className="flex-shrink-0 pt-4 border-t border-slate-100 flex justify-end gap-3">
                        <Button variant="outline" onClick={handleCloseForm}>Cancel</Button>
                        <Button 
                            onClick={viewState === 'create' ? handleCreate : handleEdit} 
                            disabled={isSaving} 
                            className="bg-indigo-600 hover:bg-indigo-700 min-w-[140px]"
                        >
                            {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                            {viewState === 'create' ? 'Save Review' : 'Update Review'}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Review</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete this review by <span className="font-bold text-slate-900">{selectedReview?.userName || 'Student'}</span>? This action cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="mt-4">
                        <Button variant="outline" onClick={() => setIsDeleteModalOpen(false)}>Cancel</Button>
                        <Button onClick={handleDelete} disabled={isSaving} className="bg-red-600 hover:bg-red-700 text-white">
                            {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                            Delete
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
