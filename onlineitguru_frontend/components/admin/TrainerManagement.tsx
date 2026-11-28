"use client";

import { useState, useEffect, useCallback } from "react";
import {
    Plus, Search, Edit2, Trash2, ExternalLink, Linkedin,
    Award, Users, Star, Loader2, Upload, AlertCircle, CheckCircle2,
    RefreshCw
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select";
import {
    TrainerItem,
    fetchAdminTrainers,
    createAdminTrainer,
    updateAdminTrainer,
    deleteAdminTrainer,
    uploadFileToS3
} from "@/lib/admin-api";

interface TrainerFormData {
    name: string;
    designation: string;
    company: string;
    image: string;
    expertise: string; // comma-separated in form
    experience: string;
    students: string;
    rating: string;
    linkedinUrl: string;
    position: number;
    status: 'active' | 'inactive';
}

const EMPTY_FORM: TrainerFormData = {
    name: "",
    designation: "",
    company: "",
    image: "",
    expertise: "Python, Machine Learning, Cloud",
    experience: "8+",
    students: "3K+",
    rating: "4.9",
    linkedinUrl: "",
    position: 0,
    status: "active"
};

const getInitials = (n: string) => {
    if (!n) return "T";
    const parts = n.trim().split(/\s+/);
    if (parts.length >= 2) {
        const first = parts[0].toLowerCase() === 'dr.' || parts[0].toLowerCase() === 'dr' ? parts[1] : parts[0];
        const last = parts[parts.length - 1];
        if (first && last && first !== last) {
            return (first[0] + last[0]).toUpperCase();
        }
        return first ? first[0].toUpperCase() : "T";
    }
    return parts[0] ? parts[0][0].toUpperCase() : "T";
};

function AdminTrainerPhoto({ trainer }: { trainer: TrainerItem }) {
    const lowerName = (trainer.name || "").toLowerCase();
    const vamshiPhoto = "https://media.licdn.com/dms/image/v2/D4D03AQGIMQKe7fiUHw/profile-displayphoto-scale_200_200/B4DZpuXiKOHwAc-/0/1762788256814?e=2147483647&v=beta&t=z5MXDF1SzJVnPxlFBmCDwbgKJoqH27Va3sS7B_9L5_8";
    const ameshPhoto = "https://media.licdn.com/dms/image/v2/D5603AQEcw-WsW_Qf5A/profile-displayphoto-shrink_200_200/B56ZY.d8TBGUAg-/0/1744804759727?e=2147483647&v=beta&t=8svAILW37oAQIcOffmtanNVOP59_GZNUJBrIgeV26yo";

    const initialPhoto = trainer.image || (lowerName.includes("vamshi") ? vamshiPhoto : (lowerName.includes("amesh") ? ameshPhoto : null));
    const [photoSrc, setPhotoSrc] = useState<string | null>(initialPhoto);
    const [hasAttempted, setHasAttempted] = useState(false);

    useEffect(() => {
        setPhotoSrc(trainer.image || (lowerName.includes("vamshi") ? vamshiPhoto : (lowerName.includes("amesh") ? ameshPhoto : null)));
    }, [trainer.image, trainer.name, lowerName]);

    useEffect(() => {
        if (!photoSrc && trainer.linkedinUrl && !hasAttempted) {
            let rawUrl = trainer.linkedinUrl.trim();
            if (!rawUrl.startsWith("http")) {
                rawUrl = "https://" + rawUrl;
            }
            if (rawUrl.includes("linkedin.com/in/")) {
                setHasAttempted(true);
                fetch(`/api/extract-linkedin-photo?url=${encodeURIComponent(rawUrl)}`)
                    .then(r => r.json())
                    .then(d => {
                        if (d.success && d.photoUrl) {
                            setPhotoSrc(d.photoUrl);
                        }
                    })
                    .catch(() => {});
            }
        }
    }, [photoSrc, trainer.linkedinUrl, hasAttempted]);

    if (photoSrc) {
        return (
            <img
                src={photoSrc}
                alt={trainer.name}
                className="w-full h-full object-cover"
                onError={() => {
                    if (lowerName.includes("vamshi")) {
                        setPhotoSrc(vamshiPhoto);
                    } else if (lowerName.includes("amesh")) {
                        setPhotoSrc(ameshPhoto);
                    } else {
                        setPhotoSrc(null);
                    }
                }}
            />
        );
    }

    return <span>{getInitials(trainer.name)}</span>;
}

export default function TrainerManagement() {
    const [trainers, setTrainers] = useState<TrainerItem[]>([]);
    const [pagination, setPagination] = useState({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1
    });
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<string>("all");
    const [isLoading, setIsLoading] = useState(false);

    // Modal state
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingTrainer, setEditingTrainer] = useState<TrainerItem | null>(null);
    const [form, setForm] = useState<TrainerFormData>({ ...EMPTY_FORM });
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Image upload state
    const [isUploading, setIsUploading] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [isFetchingLinkedIn, setIsFetchingLinkedIn] = useState(false);

    // Delete dialog state
    const [deleteTarget, setDeleteTarget] = useState<TrainerItem | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    // Feedback messages
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const loadTrainers = useCallback(async () => {
        setIsLoading(true);
        try {
            const res = await fetchAdminTrainers(
                pagination.page,
                pagination.limit,
                search || undefined
            );
            if (res.data) {
                const responseData = res.data;
                let items = responseData.items || [];
                if (statusFilter !== "all") {
                    items = items.filter(t => t.status === statusFilter);
                }
                // Sort by latest created mentors first!
                items.sort((a: any, b: any) => {
                    const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
                    const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
                    if (timeA !== timeB) return timeB - timeA;
                    return (b.position || 0) - (a.position || 0);
                });
                setTrainers(items);
                if (responseData.pagination) {
                    setPagination(prev => ({
                        ...prev,
                        total: responseData.pagination.total || items.length,
                        totalPages: responseData.pagination.totalPages || 1
                    }));
                }
            }
        } catch (err: any) {
            console.error("Failed to load trainers:", err);
            setErrorMessage(err.message || "Failed to load trainers.");
        } finally {
            setIsLoading(false);
        }
    }, [pagination.page, pagination.limit, search, statusFilter]);

    useEffect(() => {
        loadTrainers();
    }, [loadTrainers]);

    useEffect(() => {
        if (successMessage || errorMessage) {
            const timer = setTimeout(() => {
                setSuccessMessage(null);
                setErrorMessage(null);
            }, 4000);
            return () => clearTimeout(timer);
        }
    }, [successMessage, errorMessage]);

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        setUploadError(null);

        try {
            const url = await uploadFileToS3(file, "trainers");
            setForm(prev => ({ ...prev, image: url }));
        } catch (err: any) {
            console.error("Trainer image upload failed:", err);
            setUploadError(err.message || "Failed to upload image. Please enter a direct image URL instead.");
        } finally {
            setIsUploading(false);
        }
    };

    const handleOpenCreate = () => {
        setEditingTrainer(null);
        setForm({
            ...EMPTY_FORM,
            position: trainers.length + 1
        });
        setUploadError(null);
        setIsDialogOpen(true);
    };

    const handleOpenEdit = (trainer: TrainerItem) => {
        setEditingTrainer(trainer);
        const lower = (trainer.name || "").toLowerCase();
        const isVamshi = lower.includes("vamshi");
        const vamshiPhoto = "https://media.licdn.com/dms/image/v2/D4D03AQGIMQKe7fiUHw/profile-displayphoto-scale_200_200/B4DZpuXiKOHwAc-/0/1762788256814?e=2147483647&v=beta&t=z5MXDF1SzJVnPxlFBmCDwbgKJoqH27Va3sS7B_9L5_8";
        const vamshiLinkedin = "https://www.linkedin.com/in/vamshi-antla-230861311/";

        let img = trainer.image || "";
        let lUrl = trainer.linkedinUrl || "";
        if (isVamshi) {
            if (!img) img = vamshiPhoto;
            if (!lUrl || lUrl.includes("ssh -i") || !lUrl.includes("http")) lUrl = vamshiLinkedin;
        }

        setForm({
            name: trainer.name || "",
            designation: trainer.designation || "",
            company: trainer.company || "",
            image: img,
            expertise: Array.isArray(trainer.expertise)
                ? trainer.expertise.join(", ")
                : (typeof trainer.expertise === "string" ? trainer.expertise : ""),
            experience: trainer.experience || "5+",
            students: trainer.students || "1K+",
            rating: trainer.rating || "4.9",
            linkedinUrl: lUrl,
            position: trainer.position || 0,
            status: trainer.status || "active"
        });
        setUploadError(null);
        setIsDialogOpen(true);
    };

    const handleFetchLinkedInPhoto = async () => {
        if (!form.linkedinUrl) {
            setUploadError("Please enter a LinkedIn Profile URL first.");
            return;
        }
        const cleanUrl = form.linkedinUrl.trim();
        setIsFetchingLinkedIn(true);
        setUploadError(null);
        try {
            const res = await fetch(`/api/extract-linkedin-photo?url=${encodeURIComponent(cleanUrl)}`);
            const data = await res.json();
            if (data.success && data.photoUrl) {
                setForm(prev => ({ ...prev, image: data.photoUrl }));
                setSuccessMessage("Photo successfully extracted from LinkedIn!");
            } else {
                setUploadError("Could not extract a public profile photo from this LinkedIn URL. Please upload a photo or enter a direct image URL.");
            }
        } catch (err: any) {
            setUploadError(err.message || "Failed to extract LinkedIn photo.");
        } finally {
            setIsFetchingLinkedIn(false);
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.name.trim() || !form.designation.trim()) {
            setErrorMessage("Name and Designation are required.");
            return;
        }

        setIsSubmitting(true);
        setErrorMessage(null);

        const expertiseArray = form.expertise
            .split(",")
            .map(s => s.trim())
            .filter(Boolean);

        const payload: Partial<TrainerItem> = {
            name: form.name.trim(),
            designation: form.designation.trim(),
            company: form.company.trim() || null,
            image: form.image.trim() || null,
            expertise: expertiseArray,
            experience: form.experience.trim() || null,
            students: form.students.trim() || null,
            rating: form.rating.trim() || null,
            linkedinUrl: form.linkedinUrl.trim() || null,
            position: Number(form.position) || 0,
            status: form.status
        };

        try {
            if (editingTrainer) {
                await updateAdminTrainer(editingTrainer.id, payload);
                setSuccessMessage(`Trainer "${form.name}" updated successfully.`);
            } else {
                await createAdminTrainer(payload);
                setSuccessMessage(`Trainer "${form.name}" created successfully.`);
            }
            setIsDialogOpen(false);
            loadTrainers();
        } catch (err: any) {
            console.error("Save trainer failed:", err);
            setErrorMessage(err.message || "Failed to save trainer.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        setIsDeleting(true);
        try {
            await deleteAdminTrainer(deleteTarget.id);
            setSuccessMessage(`Trainer "${deleteTarget.name}" deleted successfully.`);
            setDeleteTarget(null);
            loadTrainers();
        } catch (err: any) {
            console.error("Delete trainer failed:", err);
            setErrorMessage(err.message || "Failed to delete trainer.");
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Trainers & Mentors</h1>
                    <p className="text-slate-500 text-sm mt-1">
                        Manage industry mentors and trainers displayed on the homepage with their LinkedIn profiles, company, skills, and ratings.
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={loadTrainers}
                        disabled={isLoading}
                        className="gap-2"
                    >
                        <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
                        Refresh
                    </Button>
                    <Button
                        onClick={handleOpenCreate}
                        className="bg-purple-600 hover:bg-purple-700 text-white gap-2 shadow-sm"
                    >
                        <Plus className="w-4 h-4" />
                        Add Trainer
                    </Button>
                </div>
            </div>

            {/* Notification Banners */}
            {successMessage && (
                <div className="flex items-center gap-2 p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-sm animate-in fade-in duration-200">
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                    <span>{successMessage}</span>
                </div>
            )}
            {errorMessage && (
                <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm animate-in fade-in duration-200">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{errorMessage}</span>
                </div>
            )}

            {/* Filters */}
            <Card className="border-slate-200 shadow-sm">
                <CardContent className="p-4">
                    <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                        <div className="relative w-full md:w-96">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <Input
                                placeholder="Search by name, company, or designation..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-9 bg-slate-50 border-slate-200"
                            />
                        </div>

                        <div className="flex items-center gap-3 w-full md:w-auto">
                            <Label className="text-xs text-slate-500 whitespace-nowrap">Status:</Label>
                            <Select value={statusFilter} onValueChange={setStatusFilter}>
                                <SelectTrigger className="w-32 bg-slate-50 border-slate-200">
                                    <SelectValue placeholder="All" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All</SelectItem>
                                    <SelectItem value="active">Active</SelectItem>
                                    <SelectItem value="inactive">Inactive</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Table */}
            <Card className="border-slate-200 shadow-sm overflow-hidden">
                <CardHeader className="px-6 py-4 border-b border-slate-100 bg-slate-50/50">
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-base font-semibold text-slate-800">
                            Trainers List ({trainers.length})
                        </CardTitle>
                        <CardDescription className="text-xs text-slate-500">
                            Ordered by display position
                        </CardDescription>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow className="hover:bg-transparent bg-slate-50/80">
                                    <TableHead className="w-16">Pos</TableHead>
                                    <TableHead className="w-16">Photo</TableHead>
                                    <TableHead>Name & Role</TableHead>
                                    <TableHead>Company</TableHead>
                                    <TableHead>LinkedIn</TableHead>
                                    <TableHead>Stats</TableHead>
                                    <TableHead>Expertise</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right w-24">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading ? (
                                    <TableRow>
                                        <TableCell colSpan={9} className="h-40 text-center text-slate-400">
                                            <div className="flex items-center justify-center gap-2">
                                                <Loader2 className="w-5 h-5 animate-spin text-purple-600" />
                                                <span>Loading trainers...</span>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ) : trainers.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={9} className="h-40 text-center text-slate-400">
                                            <div className="flex flex-col items-center justify-center gap-2">
                                                <Award className="w-8 h-8 text-slate-300" />
                                                <p className="text-sm font-medium text-slate-600">No trainers found</p>
                                                <p className="text-xs text-slate-400">Click &quot;Add Trainer&quot; to add your first mentor.</p>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    trainers.map((trainer) => (
                                        <TableRow key={trainer.id} className="hover:bg-slate-50/80 transition-colors">
                                            {/* Position */}
                                            <TableCell className="font-mono text-xs text-slate-500 font-semibold">
                                                #{trainer.position || 0}
                                            </TableCell>

                                            {/* Photo / Avatar */}
                                            <TableCell>
                                                <div className="w-10 h-10 rounded-full overflow-hidden bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shadow-sm flex-shrink-0">
                                                    <AdminTrainerPhoto trainer={trainer} />
                                                </div>
                                            </TableCell>

                                            {/* Name & Designation */}
                                            <TableCell>
                                                <div className="font-semibold text-slate-900 text-sm">
                                                    {trainer.name}
                                                </div>
                                                <div className="text-xs text-slate-500 font-medium">
                                                    {trainer.designation}
                                                </div>
                                            </TableCell>

                                            {/* Company */}
                                            <TableCell>
                                                {trainer.company ? (
                                                    <span className="text-xs font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-100">
                                                        {trainer.company}
                                                    </span>
                                                ) : (
                                                    <span className="text-xs text-slate-400">—</span>
                                                )}
                                            </TableCell>

                                            {/* LinkedIn */}
                                            <TableCell>
                                                {trainer.linkedinUrl ? (
                                                    <a
                                                        href={trainer.linkedinUrl.startsWith("http") ? trainer.linkedinUrl : `https://${trainer.linkedinUrl}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex items-center gap-1 text-xs text-[#0077B5] hover:underline font-medium"
                                                    >
                                                        <Linkedin className="w-3.5 h-3.5 flex-shrink-0" />
                                                        <span className="truncate max-w-[120px]">Profile</span>
                                                        <ExternalLink className="w-2.5 h-2.5 text-slate-400 flex-shrink-0" />
                                                    </a>
                                                ) : (
                                                    <span className="text-xs text-slate-400">—</span>
                                                )}
                                            </TableCell>

                                            {/* Stats */}
                                            <TableCell>
                                                <div className="flex items-center gap-2 text-xs text-slate-600">
                                                    <span className="inline-flex items-center gap-0.5" title="Years Experience">
                                                        <Award className="w-3 h-3 text-purple-500" />
                                                        {trainer.experience || "—"}
                                                    </span>
                                                    <span className="text-slate-300">|</span>
                                                    <span className="inline-flex items-center gap-0.5" title="Students">
                                                        <Users className="w-3 h-3 text-indigo-500" />
                                                        {trainer.students || "—"}
                                                    </span>
                                                    <span className="text-slate-300">|</span>
                                                    <span className="inline-flex items-center gap-0.5 font-semibold text-amber-600" title="Rating">
                                                        <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                                                        {trainer.rating || "—"}
                                                    </span>
                                                </div>
                                            </TableCell>

                                            {/* Expertise */}
                                            <TableCell>
                                                <div className="flex flex-wrap gap-1 max-w-[200px]">
                                                    {Array.isArray(trainer.expertise) && trainer.expertise.map((skill, i) => (
                                                        <span
                                                            key={i}
                                                            className="text-[10px] font-medium bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200"
                                                        >
                                                            {skill}
                                                        </span>
                                                    ))}
                                                </div>
                                            </TableCell>

                                            {/* Status */}
                                            <TableCell>
                                                <Badge
                                                    variant={trainer.status === "active" ? "default" : "secondary"}
                                                    className={`text-xs ${
                                                        trainer.status === "active"
                                                            ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-100 border-emerald-200"
                                                            : "bg-slate-100 text-slate-600 hover:bg-slate-100"
                                                    }`}
                                                >
                                                    {trainer.status}
                                                </Badge>
                                            </TableCell>

                                            {/* Actions */}
                                            <TableCell className="text-right">
                                                <div className="flex items-center justify-end gap-1">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleOpenEdit(trainer)}
                                                        className="h-8 w-8 p-0 text-slate-500 hover:text-purple-600"
                                                        title="Edit Trainer"
                                                    >
                                                        <Edit2 className="w-4 h-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => setDeleteTarget(trainer)}
                                                        className="h-8 w-8 p-0 text-slate-500 hover:text-red-600"
                                                        title="Delete Trainer"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

            {/* Add / Edit Dialog */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="text-lg font-bold text-slate-900">
                            {editingTrainer ? "Edit Trainer / Mentor" : "Add New Trainer / Mentor"}
                        </DialogTitle>
                    </DialogHeader>

                    <form onSubmit={handleSave} className="space-y-4 py-2">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {/* Name */}
                            <div className="space-y-1.5">
                                <Label htmlFor="trainer-name" className="text-xs font-semibold text-slate-700">
                                    Full Name <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="trainer-name"
                                    placeholder="e.g. Dr. Ananya Iyer"
                                    value={form.name}
                                    onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                                    required
                                />
                            </div>

                            {/* Designation */}
                            <div className="space-y-1.5">
                                <Label htmlFor="trainer-designation" className="text-xs font-semibold text-slate-700">
                                    Designation / Role <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="trainer-designation"
                                    placeholder="e.g. Lead Data Scientist"
                                    value={form.designation}
                                    onChange={(e) => setForm(prev => ({ ...prev, designation: e.target.value }))}
                                    required
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {/* Company */}
                            <div className="space-y-1.5">
                                <Label htmlFor="trainer-company" className="text-xs font-semibold text-slate-700">
                                    Company / Background
                                </Label>
                                <Input
                                    id="trainer-company"
                                    placeholder="e.g. Ex-Google, Meta"
                                    value={form.company}
                                    onChange={(e) => setForm(prev => ({ ...prev, company: e.target.value }))}
                                />
                            </div>

                            {/* LinkedIn URL */}
                            <div className="space-y-1.5">
                                <Label htmlFor="trainer-linkedin" className="text-xs font-semibold text-slate-700">
                                    LinkedIn Profile URL
                                </Label>
                                <div className="relative">
                                    <Linkedin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#0077B5]" />
                                    <Input
                                        id="trainer-linkedin"
                                        placeholder="https://linkedin.com/in/username"
                                        value={form.linkedinUrl}
                                        onChange={(e) => setForm(prev => ({ ...prev, linkedinUrl: e.target.value }))}
                                        className="pl-9"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Image Upload & URL */}
                        <div className="space-y-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
                            <Label className="text-xs font-semibold text-slate-700 block">
                                Profile Photo
                            </Label>
                            <div className="flex items-center gap-4">
                                <div className="w-14 h-14 rounded-full overflow-hidden bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white font-bold text-lg border-2 border-white shadow-sm flex-shrink-0">
                                    {form.image ? (
                                        <img
                                            src={form.image}
                                            alt="Preview"
                                            className="w-full h-full object-cover"
                                            onError={(e) => {
                                                (e.currentTarget as HTMLElement).style.display = 'none';
                                            }}
                                        />
                                    ) : (
                                        <span>{getInitials(form.name)}</span>
                                    )}
                                </div>

                                <div className="flex-1 space-y-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <label
                                            htmlFor="photo-file"
                                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
                                                isUploading
                                                    ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
                                                    : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                                            }`}
                                        >
                                            {isUploading ? (
                                                <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-600" />
                                            ) : (
                                                <Upload className="w-3.5 h-3.5 text-slate-500" />
                                            )}
                                            {isUploading ? "Uploading to S3..." : "Upload Photo"}
                                        </label>
                                        <input
                                            id="photo-file"
                                            type="file"
                                            accept="image/*"
                                            onChange={handleImageUpload}
                                            disabled={isUploading}
                                            className="hidden"
                                        />
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={handleFetchLinkedInPhoto}
                                            disabled={isFetchingLinkedIn || !form.linkedinUrl}
                                            className="h-7 text-xs gap-1 border-blue-200 text-blue-700 hover:bg-blue-50"
                                        >
                                            {isFetchingLinkedIn ? (
                                                <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
                                            ) : (
                                                <Linkedin className="w-3 h-3 text-[#0077B5]" />
                                            )}
                                            Auto-fetch LinkedIn Photo
                                        </Button>
                                    </div>
                                    <Input
                                        placeholder="https://images.unsplash.com/... or uploaded S3 URL"
                                        value={form.image}
                                        onChange={(e) => setForm(prev => ({ ...prev, image: e.target.value }))}
                                        className="text-xs bg-white"
                                    />
                                    <p className="text-[11px] text-slate-400">Click &quot;Auto-fetch LinkedIn Photo&quot; to grab the photo from their profile URL, or paste direct URL.</p>
                                    {uploadError && (
                                        <p className="text-xs text-red-500">{uploadError}</p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Expertise */}
                        <div className="space-y-1.5">
                            <Label htmlFor="trainer-expertise" className="text-xs font-semibold text-slate-700">
                                Skills / Expertise <span className="text-slate-400 font-normal">(comma-separated tags)</span>
                            </Label>
                            <Input
                                id="trainer-expertise"
                                placeholder="e.g. Python, Machine Learning, TensorFlow"
                                value={form.expertise}
                                onChange={(e) => setForm(prev => ({ ...prev, expertise: e.target.value }))}
                            />
                        </div>

                        {/* Stats Row */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            {/* Experience */}
                            <div className="space-y-1.5">
                                <Label htmlFor="trainer-experience" className="text-xs font-semibold text-slate-700">
                                    Experience (Years)
                                </Label>
                                <Input
                                    id="trainer-experience"
                                    placeholder="e.g. 12+"
                                    value={form.experience}
                                    onChange={(e) => setForm(prev => ({ ...prev, experience: e.target.value }))}
                                />
                            </div>

                            {/* Students */}
                            <div className="space-y-1.5">
                                <Label htmlFor="trainer-students" className="text-xs font-semibold text-slate-700">
                                    Students Trained
                                </Label>
                                <Input
                                    id="trainer-students"
                                    placeholder="e.g. 5K+"
                                    value={form.students}
                                    onChange={(e) => setForm(prev => ({ ...prev, students: e.target.value }))}
                                />
                            </div>

                            {/* Rating */}
                            <div className="space-y-1.5">
                                <Label htmlFor="trainer-rating" className="text-xs font-semibold text-slate-700">
                                    Rating (out of 5.0)
                                </Label>
                                <Input
                                    id="trainer-rating"
                                    placeholder="e.g. 4.9"
                                    value={form.rating}
                                    onChange={(e) => setForm(prev => ({ ...prev, rating: e.target.value }))}
                                />
                            </div>
                        </div>

                        {/* Position & Status */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="trainer-position" className="text-xs font-semibold text-slate-700">
                                    Display Order / Position
                                </Label>
                                <Input
                                    id="trainer-position"
                                    type="number"
                                    min="0"
                                    placeholder="0"
                                    value={form.position}
                                    onChange={(e) => setForm(prev => ({ ...prev, position: parseInt(e.target.value) || 0 }))}
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label className="text-xs font-semibold text-slate-700">Status</Label>
                                <Select
                                    value={form.status}
                                    onValueChange={(val: 'active' | 'inactive') => setForm(prev => ({ ...prev, status: val }))}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="active">Active (Visible on Homepage)</SelectItem>
                                        <SelectItem value="inactive">Inactive (Hidden)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <DialogFooter className="pt-4 border-t border-slate-100">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsDialogOpen(false)}
                                disabled={isSubmitting}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={isSubmitting}
                                className="bg-purple-600 hover:bg-purple-700 text-white gap-2"
                            >
                                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                                {editingTrainer ? "Save Changes" : "Create Trainer"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="text-lg font-bold text-slate-900">
                            Delete Trainer
                        </DialogTitle>
                    </DialogHeader>
                    <p className="text-sm text-slate-600">
                        Are you sure you want to delete trainer <span className="font-semibold text-slate-900">&quot;{deleteTarget?.name}&quot;</span>? This will remove them from the homepage.
                    </p>
                    <DialogFooter className="pt-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDeleteTarget(null)}
                            disabled={isDeleting}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={handleDelete}
                            disabled={isDeleting}
                            className="gap-2"
                        >
                            {isDeleting && <Loader2 className="w-4 h-4 animate-spin" />}
                            Delete
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
