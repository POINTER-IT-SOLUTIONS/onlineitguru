"use client";

import { useState, useEffect } from "react";
import { Plus, Loader2, Calendar as CalendarIcon, Edit, Trash2, CheckCircle2, AlertCircle } from "lucide-react";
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
    DialogHeader,
    DialogTitle,
    DialogFooter
} from "@/components/ui/dialog";
import axiosClient from "@/lib/axios-client";
import { useAdminStore } from "@/store/adminStore";

const EMPTY_FORM = {
    courseId: "",
    name: "",
    startDate: "",
    endDate: "",
    timing: "",
    timezone: "Asia/Kolkata",
    description: "",
    sortOrder: 0,
    isActive: true,
};

export default function UpcomingBatchManagement() {
    const { adminCourses, fetchAllCourses } = useAdminStore();
    
    const [batches, setBatches] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingBatch, setEditingBatch] = useState<any | null>(null);
    const [form, setForm] = useState({ ...EMPTY_FORM });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [actionError, setActionError] = useState<string | null>(null);
    const [actionSuccess, setActionSuccess] = useState<string | null>(null);

    const isBatchExpired = (startDateStr: string) => {
        if (!startDateStr) return false;
        try {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const batchDate = new Date(startDateStr);
            if (isNaN(batchDate.getTime())) return false;
            batchDate.setHours(0, 0, 0, 0);
            return batchDate.getTime() <= today.getTime();
        } catch {
            return false;
        }
    };

    const fetchBatches = async () => {
        setIsLoading(true);
        try {
            const res = await axiosClient.get("/admin/upcoming-batches?limit=100");
            if (res.data?.success && res.data?.data?.items) {
                const today = new Date();
                today.setHours(0, 0, 0, 0);

                const sortedItems = [...res.data.data.items].sort((a: any, b: any) => {
                    const dateA = a.startDate ? new Date(a.startDate) : null;
                    const dateB = b.startDate ? new Date(b.startDate) : null;

                    if (dateA && !isNaN(dateA.getTime())) dateA.setHours(0, 0, 0, 0);
                    if (dateB && !isNaN(dateB.getTime())) dateB.setHours(0, 0, 0, 0);

                    const isExpiredA = dateA && !isNaN(dateA.getTime()) ? dateA.getTime() <= today.getTime() : false;
                    const isExpiredB = dateB && !isNaN(dateB.getTime()) ? dateB.getTime() <= today.getTime() : false;

                    // 1. Non-expired first, expired last
                    if (isExpiredA !== isExpiredB) {
                        return isExpiredA ? 1 : -1;
                    }

                    // 2. Sort by sortOrder
                    const orderA = a.sortOrder ?? 0;
                    const orderB = b.sortOrder ?? 0;
                    if (orderA !== orderB) {
                        return orderA - orderB;
                    }

                    // 3. Sort by startDate chronologically
                    const timeA = dateA && !isNaN(dateA.getTime()) ? dateA.getTime() : 0;
                    const timeB = dateB && !isNaN(dateB.getTime()) ? dateB.getTime() : 0;
                    return timeA - timeB;
                });

                setBatches(sortedItems);
            }
        } catch (error) {
            console.error("Failed to fetch batches:", error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchBatches();
        if (adminCourses.length === 0) {
            fetchAllCourses(1, 100);
        }
    }, []);

    const openCreate = () => {
        setEditingBatch(null);
        setForm({ ...EMPTY_FORM });
        setActionError(null);
        setActionSuccess(null);
        setIsDialogOpen(true);
    };

    const openEdit = (batch: any) => {
        setEditingBatch(batch);
        setForm({
            courseId: batch.courseId || "",
            name: batch.name || "",
            startDate: batch.startDate || "",
            endDate: batch.endDate || "",
            timing: batch.timing || "",
            timezone: batch.timezone || "Asia/Kolkata",
            description: batch.description || "",
            sortOrder: batch.sortOrder ?? 0,
            isActive: batch.isActive ?? true,
        });
        setActionError(null);
        setActionSuccess(null);
        setIsDialogOpen(true);
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this batch?")) return;
        try {
            await axiosClient.delete(`/admin/upcoming-batches/${id}`);
            fetchBatches();
        } catch (error) {
            console.error("Delete failed:", error);
            alert("Failed to delete batch");
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setActionError(null);
        setActionSuccess(null);
        setIsSubmitting(true);

        let formattedTiming = form.timing ? form.timing.trim() : "";
        if (formattedTiming && !/IST/i.test(formattedTiming)) {
            formattedTiming = `${formattedTiming} (IST)`;
        }

        const payload: any = {
            ...form,
            timing: formattedTiming,
            timezone: form.timezone || "Asia/Kolkata",
            courseId: form.courseId || undefined,
            sortOrder: Number(form.sortOrder)
        };

        try {
            let res;
            if (editingBatch) {
                res = await axiosClient.patch(`/admin/upcoming-batches/${editingBatch.id}`, payload);
            } else {
                res = await axiosClient.post(`/admin/upcoming-batches`, payload);
            }

            if (res.data?.success) {
                setActionSuccess(editingBatch ? "Batch updated successfully!" : "Batch created successfully!");
                await fetchBatches();
                setTimeout(() => setIsDialogOpen(false), 1200);
            } else {
                setActionError("Operation failed.");
            }
        } catch (error: any) {
            setActionError(error.response?.data?.message || error.message || "An error occurred.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Upcoming Batches</h1>
                    <p className="text-slate-500 text-sm mt-0.5">Manage upcoming batches and cohorts.</p>
                </div>
                <Button className="bg-indigo-600 hover:bg-indigo-700 gap-2 font-semibold" onClick={openCreate}>
                    <Plus className="h-4 w-4" />
                    New Batch
                </Button>
            </div>

            <Card className="border border-slate-100 shadow-sm rounded-xl overflow-hidden">
                <CardHeader className="bg-slate-50/60 border-b border-slate-100 px-6 py-4">
                    <CardTitle className="text-sm font-bold text-slate-800">All Batches</CardTitle>
                    <CardDescription className="text-xs text-slate-400 mt-0.5">List of all scheduled training batches.</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    {isLoading ? (
                        <div className="flex justify-center py-16">
                            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                        </div>
                    ) : (
                        <Table>
                            <TableHeader className="bg-slate-50/40">
                                <TableRow className="border-b border-slate-100">
                                    <TableHead className="font-semibold text-slate-600 text-xs py-3 px-6">Name</TableHead>
                                    <TableHead className="font-semibold text-slate-600 text-xs py-3">Course</TableHead>
                                    <TableHead className="font-semibold text-slate-600 text-xs py-3">Start Date</TableHead>
                                    <TableHead className="font-semibold text-slate-600 text-xs py-3">Timing</TableHead>
                                    <TableHead className="font-semibold text-slate-600 text-xs py-3">Status</TableHead>
                                    <TableHead className="font-semibold text-slate-600 text-xs py-3 text-right px-6">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {batches.map((batch: any) => (
                                    <TableRow key={batch.id} className="border-b border-slate-50 hover:bg-slate-50/30">
                                        <TableCell className="px-6 py-3 font-bold text-slate-900 text-sm">{batch.name}</TableCell>
                                        <TableCell className="text-slate-600 text-xs">{batch.courseTitle || <span className="text-slate-400 italic">Global (All Courses)</span>}</TableCell>
                                        <TableCell className="text-slate-600 text-sm font-semibold">{batch.startDate}</TableCell>
                                        <TableCell className="text-slate-600 text-xs">{batch.timing}</TableCell>
                                        <TableCell>
                                            {isBatchExpired(batch.startDate) ? (
                                                <span className="px-2 py-1 bg-rose-100 text-rose-700 text-[10px] font-bold rounded-full uppercase">Closed</span>
                                            ) : batch.isActive ? (
                                                <span className="px-2 py-1 bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded-full uppercase">Active</span>
                                            ) : (
                                                <span className="px-2 py-1 bg-slate-100 text-slate-500 text-[10px] font-bold rounded-full uppercase">Inactive</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right px-6 py-3">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <Button
                                                    variant="outline"
                                                    size="icon"
                                                    className="h-8 w-8 text-indigo-600 hover:bg-indigo-50 border-slate-200"
                                                    onClick={() => openEdit(batch)}
                                                >
                                                    <Edit className="h-3.5 w-3.5" />
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    size="icon"
                                                    className="h-8 w-8 text-red-600 hover:bg-red-50 border-slate-200"
                                                    onClick={() => handleDelete(batch.id)}
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {batches.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={6} className="text-center py-16 text-slate-400 text-xs font-semibold">
                                            No batches found. Create one using the "New Batch" button.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="max-w-lg w-[90vw] rounded-2xl">
                    <DialogHeader>
                        <DialogTitle className="text-sm font-bold text-slate-900">
                            {editingBatch ? `Edit Batch: ${editingBatch.name}` : "Create New Batch"}
                        </DialogTitle>
                    </DialogHeader>

                    {actionError && (
                        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-600 text-xs px-3 py-2 rounded-lg">
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                            {actionError}
                        </div>
                    )}
                    {actionSuccess && (
                        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-600 text-xs px-3 py-2 rounded-lg">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            {actionSuccess}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4 py-1">
                        <div className="space-y-1.5">
                            <Label className="text-xs font-bold text-slate-700">Course</Label>
                            <select
                                value={form.courseId}
                                onChange={e => setForm(prev => ({ ...prev, courseId: e.target.value }))}
                                className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <option value="">Global (Applies to ALL Courses)</option>
                                {/* {adminCourses.map((c: any) => (
                                    <option key={c.id} value={c.id}>{c.title}</option>
                                ))} */}
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <Label className="text-xs font-bold text-slate-700">Batch Name <span className="text-red-500">*</span></Label>
                            <Input
                                value={form.name}
                                onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))}
                                className="h-10 text-sm border-slate-200"
                                placeholder="e.g. AWS Weekend Batch"
                                required
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label className="text-xs font-bold text-slate-700">Start Date</Label>
                                <Input
                                    type="date"
                                    value={form.startDate}
                                    onChange={e => setForm(prev => ({ ...prev, startDate: e.target.value }))}
                                    className="h-10 text-sm border-slate-200"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label className="text-xs font-bold text-slate-700">End Date</Label>
                                <Input
                                    type="date"
                                    value={form.endDate}
                                    onChange={e => setForm(prev => ({ ...prev, endDate: e.target.value }))}
                                    className="h-10 text-sm border-slate-200"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label className="text-xs font-bold text-slate-700">Timing</Label>
                                <Input
                                    value={form.timing}
                                    onChange={e => setForm(prev => ({ ...prev, timing: e.target.value }))}
                                    onBlur={() => {
                                        if (form.timing && form.timing.trim() !== "" && !/IST/i.test(form.timing)) {
                                            setForm(prev => ({ ...prev, timing: `${prev.timing.trim()} (IST)` }));
                                        }
                                    }}
                                    className="h-10 text-sm border-slate-200"
                                    placeholder="e.g. 6:30 AM - 7:30 AM (IST)"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label className="text-xs font-bold text-slate-700">Timezone</Label>
                                <Input
                                    value={form.timezone}
                                    onChange={e => setForm(prev => ({ ...prev, timezone: e.target.value }))}
                                    className="h-10 text-sm border-slate-200"
                                    placeholder="Asia/Kolkata"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label className="text-xs font-bold text-slate-700">Sort Order</Label>
                                <Input
                                    type="number"
                                    value={form.sortOrder}
                                    onChange={e => setForm(prev => ({ ...prev, sortOrder: Number(e.target.value) }))}
                                    className="h-10 text-sm border-slate-200"
                                    placeholder="0"
                                />
                            </div>
                            <div className="flex items-center space-x-2 pt-8">
                                <input
                                    type="checkbox"
                                    id="isActive"
                                    checked={form.isActive}
                                    onChange={e => setForm(prev => ({ ...prev, isActive: e.target.checked }))}
                                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
                                />
                                <Label htmlFor="isActive" className="text-xs font-bold text-slate-700">Active</Label>
                            </div>
                        </div>

                        <DialogFooter className="pt-3 border-t border-slate-100">
                            <Button type="button" variant="outline" size="sm" onClick={() => setIsDialogOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" size="sm" className="bg-indigo-600 text-white font-bold px-5" disabled={isSubmitting}>
                                {isSubmitting ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : null}
                                {editingBatch ? "Save Changes" : "Create Batch"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
