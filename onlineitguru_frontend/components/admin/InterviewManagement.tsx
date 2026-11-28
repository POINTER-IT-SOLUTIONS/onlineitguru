"use client";

import { Plus, Loader2, HelpCircle, ChevronLeft, ChevronRight, Calendar, Edit, Trash2, ArrowLeft, Search, X } from "lucide-react";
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
import SEOForm from "./SEOForm";
import { uploadFileToS3, fetchAdminContentById } from "@/lib/admin-api";

const slugify = (text: string) => {
    return text
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/[\s_]+/g, "-")
        .replace(/^-+|-+$/g, "");
};

export default function InterviewManagement() {
    const { adminContent, contentPagination, fetchContentList, createContentItem, updateContentItem, deleteContentItem, isLoading, adminCategories, fetchCategories } = useAdminStore();
    
    const [viewState, setViewState] = useState<'list' | 'create' | 'edit'>('list');
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState<any>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [activeMainTab, setActiveMainTab] = useState<'general' | 'seo'>('general');

    const [formData, setFormData] = useState({
        title: "",
        slug: "",
        categoryId: "",
        content: "",
        featureImage: "",
        keywords: ""
    });

    const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newTitle = e.target.value;
        const newSlug = slugify(newTitle);
        setFormData(prev => ({
            ...prev,
            title: newTitle,
            slug: viewState === 'create' || !prev.slug ? newSlug : prev.slug
        }));
    };

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        setUploadError(null);

        try {
            const url = await uploadFileToS3(file, "interviews");
            setFormData(prev => ({ ...prev, featureImage: url }));
        } catch (err: any) {
            console.error("S3 upload failed:", err);
            setUploadError(err.message || "Failed to upload image. Please try again.");
        } finally {
            setIsUploading(false);
        }
    };

    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("");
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
        fetchContentList('interview-questions', page, 10, debouncedSearch);
        if (adminCategories.length === 0) {
            fetchCategories();
        }
    }, [fetchContentList, fetchCategories, adminCategories.length, page, debouncedSearch]);


    const handlePageChange = (newPage: number) => {
        if (newPage < 1) return;
        setPage(newPage);
    };

    const handleOpenCreate = () => {
        setFormData({
            title: "",
            slug: "",
            categoryId: adminCategories[0]?.id ? String(adminCategories[0].id) : "",
            content: "",
            featureImage: "",
            keywords: ""
        });
        setViewState('create');
        setIsFormOpen(true);
    };

    const handleOpenEdit = async (item: any) => {
        setSelectedItem(item);
        setViewState('edit');
        setIsFormOpen(true);

        const itemKw = (item.keywords || "").toLowerCase();
        const matchedCat = adminCategories.find(c =>
            String(c.id) === String(item.categoryId) ||
            (c.title && itemKw.includes(c.title.toLowerCase()))
        );
        const activeCatId = item.categoryId
            ? String(item.categoryId)
            : (item.category?.id ? String(item.category.id) : (matchedCat ? String(matchedCat.id) : (adminCategories[0]?.id ? String(adminCategories[0].id) : "")));

        setFormData({
            title: item.title || "",
            slug: item.slug || "",
            categoryId: activeCatId,
            content: item.content || "",
            featureImage: item.featureImage || "",
            keywords: item.keywords || ""
        });

        try {
            const itemId = item.id || item._id;
            if (itemId) {
                const res = await fetchAdminContentById('interview-questions', itemId);
                if (res?.success && res?.data) {
                    const fullItem = res.data;
                    const fullKw = (fullItem.keywords || "").toLowerCase();
                    const fullCat = adminCategories.find(c =>
                        String(c.id) === String(fullItem.categoryId) ||
                        (c.title && fullKw.includes(c.title.toLowerCase()))
                    );
                    const fullCatId = fullItem.categoryId
                        ? String(fullItem.categoryId)
                        : (fullItem.category?.id ? String(fullItem.category.id) : (fullCat ? String(fullCat.id) : activeCatId));

                    setFormData({
                        title: fullItem.title || "",
                        slug: fullItem.slug || "",
                        categoryId: fullCatId,
                        content: fullItem.content || "",
                        featureImage: fullItem.featureImage || "",
                        keywords: fullItem.keywords || ""
                    });
                }
            }
        } catch (err) {
            console.error("Failed to load full item content:", err);
        }
    };

    const handleOpenDelete = (item: any) => {
        setSelectedItem(item);
        setIsDeleteModalOpen(true);
    };

    const handleCloseForm = () => {
        setIsFormOpen(false);
        setViewState('list');
        setActiveMainTab('general');
    };

    const handleCreate = async () => {
        setIsSaving(true);
        const selectedCat = adminCategories.find(c => String(c.id) === String(formData.categoryId));
        let updatedKeywords = formData.keywords || "";
        if (selectedCat?.title) {
            const catName = selectedCat.title;
            if (!updatedKeywords.toLowerCase().includes(catName.toLowerCase())) {
                updatedKeywords = updatedKeywords ? `${catName}, ${updatedKeywords}` : catName;
            }
        }
        const submissionData = {
            ...formData,
            slug: formData.slug || slugify(formData.title),
            keywords: updatedKeywords
        };
        const res = await createContentItem('interview-questions', submissionData);
        setIsSaving(false);
        if (res.success) {
            handleCloseForm();
            await fetchContentList('interview-questions', 1, 10, debouncedSearch);
        } else {
            alert(res.message || "Failed to create question");
        }
    };

    const handleEdit = async () => {
        if (!selectedItem) return;
        setIsSaving(true);
        const itemId = selectedItem.id || selectedItem._id;
        const selectedCat = adminCategories.find(c => String(c.id) === String(formData.categoryId));
        let updatedKeywords = formData.keywords || "";
        if (selectedCat?.title) {
            const catName = selectedCat.title;
            if (!updatedKeywords.toLowerCase().includes(catName.toLowerCase())) {
                updatedKeywords = updatedKeywords ? `${catName}, ${updatedKeywords}` : catName;
            }
        }
        const submissionData = {
            ...formData,
            slug: formData.slug || slugify(formData.title),
            keywords: updatedKeywords
        };
        const res = await updateContentItem('interview-questions', itemId, submissionData);
        setIsSaving(false);
        if (res.success) {
            handleCloseForm();
            await fetchContentList('interview-questions', page, 10, debouncedSearch);
        } else {
            alert(res.message || "Failed to update question");
        }
    };

    const handleDelete = async () => {
        if (!selectedItem) return;
        setIsSaving(true);
        const itemId = selectedItem.id || selectedItem._id;
        const res = await deleteContentItem('interview-questions', itemId);
        setIsSaving(false);
        if (res.success) {
            setIsDeleteModalOpen(false);
            await fetchContentList('interview-questions', page, 10, debouncedSearch);
        } else {
            alert(res.message || "Failed to delete question");
        }
    };

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Interview Questions</h1>
                    <p className="text-slate-500">Manage and publish interview questions.</p>
                </div>
                <Button onClick={handleOpenCreate} className="bg-indigo-600 hover:bg-indigo-700 gap-2">
                    <Plus className="h-4 w-4" />
                    New Question
                </Button>
            </div>

            {/* Live Filter Controls */}
            <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg w-full sm:max-w-md focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500 focus-within:bg-white transition-all">
                    <Search className="h-4 w-4 text-slate-400 shrink-0" />
                    <input 
                        type="text" 
                        placeholder="Search question, slug, keywords..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="bg-transparent border-none outline-none text-xs w-full text-slate-700 placeholder:text-slate-400"
                    />
                    {searchQuery && (
                        <button onClick={() => setSearchQuery("")} className="text-slate-400 hover:text-slate-600">
                            <X className="h-3.5 w-3.5" />
                        </button>
                    )}
                </div>

                <div className="flex gap-3 w-full sm:w-auto">
                    <select 
                        value={selectedCategory} 
                        onChange={(e) => setSelectedCategory(e.target.value)}
                        className="h-10 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 w-full sm:w-48 font-medium text-slate-700 cursor-pointer"
                    >
                        <option value="">All Categories</option>
                        {adminCategories.map(cat => (
                            <option key={cat.id} value={cat.id}>{cat.title}</option>
                        ))}
                    </select>
                </div>
            </div>

            <Card className="border-none shadow-sm">
                <CardHeader>
                    <div>
                        <CardTitle>All Interview Questions</CardTitle>
                        <CardDescription>A list of all published and draft questions.</CardDescription>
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
                                        <TableHead>Title</TableHead>
                                        <TableHead>Category</TableHead>
                                        <TableHead>Published Date</TableHead>
                                        <TableHead>Slug</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {(() => {
                                        const filteredItems = adminContent.filter((item) => {
                                            if (!selectedCategory) return true;
                                            const catId = item.categoryId ? String(item.categoryId) : (item.category?.id ? String(item.category.id) : "");
                                            return catId === String(selectedCategory);
                                        });

                                        if (filteredItems.length === 0) {
                                            return (
                                                <TableRow>
                                                    <TableCell colSpan={5} className="text-center py-12 text-slate-500">
                                                        {debouncedSearch ? `No interview questions matching "${debouncedSearch}" found.` : "No interview questions found."}
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        }

                                        return filteredItems.map((item) => (
                                            <TableRow key={item.id}>
                                                <TableCell className="font-bold text-slate-900">
                                                    <div className="flex items-center gap-3">
                                                        <div className="bg-slate-100 p-2 rounded-lg">
                                                            <HelpCircle className="h-4 w-4 text-slate-600" />
                                                        </div>
                                                        {item.title}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700">
                                                        {item.category?.title || adminCategories.find(c => String(c.id) === String(item.categoryId))?.title || 'Uncategorized'}
                                                    </span>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-2 text-slate-500 text-sm">
                                                        <Calendar className="h-3 w-3" />
                                                        {item.publishedAt ? new Date(item.publishedAt).toLocaleDateString() : 'Draft'}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-xs text-slate-400 font-mono">{item.slug}</TableCell>
                                                <TableCell className="text-right flex items-center justify-end gap-2">
                                                    <Button onClick={() => handleOpenEdit(item)} variant="ghost" size="sm" className="text-indigo-600">
                                                        <Edit className="h-4 w-4" />
                                                    </Button>
                                                    <Button onClick={() => handleOpenDelete(item)} variant="ghost" size="sm" className="text-red-600 hover:text-red-700 hover:bg-red-50">
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ));
                                    })()}
                                </TableBody>
                            </Table>

                            {/* Pagination Controls */}
                            {(() => {
                                const currentPageNum = contentPagination?.page || page;
                                const totalPagesNum = contentPagination?.totalPages || 1;
                                return (
                                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 pt-6 border-t border-slate-100">
                                        <p className="text-sm text-slate-500">
                                            Showing page <span className="font-bold text-slate-900">{currentPageNum}</span> of <span className="font-bold text-slate-900">{totalPagesNum}</span>
                                             {contentPagination?.total ? ` (${contentPagination.total} total questions)` : ''}
                                        </p>
                                        <div className="flex gap-2">
                                            <Button 
                                                variant="outline" 
                                                size="sm" 
                                                onClick={() => handlePageChange(currentPageNum - 1)}
                                                disabled={currentPageNum <= 1}
                                            >
                                                <ChevronLeft className="h-4 w-4 mr-1" /> Previous
                                            </Button>
                                            <Button 
                                                variant="outline" 
                                                size="sm" 
                                                onClick={() => handlePageChange(currentPageNum + 1)}
                                                disabled={currentPageNum >= totalPagesNum}
                                            >
                                                Next <ChevronRight className="h-4 w-4 ml-1" />
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })()}
                        </>
                    )}
                </CardContent>
            </Card>

            {/* Create/Edit Modal Dialog */}
            <Dialog open={isFormOpen} onOpenChange={(open) => { if(!open) handleCloseForm(); }}>
                <DialogContent className="!max-w-none w-3/4 h-[92vh] max-h-[92vh] overflow-hidden flex flex-col rounded-2xl">
                    <DialogHeader className="flex-shrink-0">
                        <DialogTitle className="text-xl font-bold text-slate-900 flex justify-between items-center pr-6">
                            <span>{viewState === 'create' ? 'Create Interview Question' : 'Edit Interview Question'}</span>
                            <div className="flex space-x-1 bg-slate-100/80 p-1 rounded-xl w-fit font-normal">
                                <button
                                    type="button"
                                    onClick={() => setActiveMainTab("general")}
                                    className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                                        activeMainTab === "general"
                                            ? "bg-white text-indigo-600 shadow-sm"
                                            : "text-slate-500 hover:text-slate-900"
                                    }`}
                                >
                                    General Info
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveMainTab("seo")}
                                    className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                                        activeMainTab === "seo"
                                            ? "bg-white text-indigo-600 shadow-sm"
                                            : "text-slate-500 hover:text-slate-900"
                                    }`}
                                >
                                    SEO Settings
                                </button>
                            </div>
                        </DialogTitle>
                        <DialogDescription className="text-slate-500 text-xs">
                            {viewState === 'create' ? 'Add a new interview question to the platform.' : 'Modify existing question details.'}
                        </DialogDescription>
                    </DialogHeader>

                    {activeMainTab === "general" ? (
                        <>

                    <div className="flex-1 overflow-auto py-4 space-y-6">
                        <div className="grid gap-6">
                            <div className="grid gap-2">
                                <Label htmlFor="title" className="font-semibold text-slate-700">Title</Label>
                                <Input id="title" className="h-11" value={formData.title} onChange={handleTitleChange} placeholder="e.g. Explain React Lifecycle" />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="grid gap-2">
                                    <div className="flex items-center justify-between">
                                        <Label htmlFor="slug" className="font-semibold text-slate-700">Slug</Label>
                                        <button 
                                            type="button" 
                                            onClick={() => setFormData(prev => ({ ...prev, slug: slugify(prev.title) }))}
                                            className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer"
                                        >
                                            Auto-generate from Title
                                        </button>
                                    </div>
                                    <Input id="slug" className="h-11 font-mono text-sm" value={formData.slug} onChange={(e) => setFormData({...formData, slug: e.target.value})} placeholder="e.g. explain-react-lifecycle" />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="category" className="font-semibold text-slate-700">Category</Label>
                                    <select
                                        id="category"
                                        className="h-11 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-medium text-slate-700 cursor-pointer"
                                        value={formData.categoryId}
                                        onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                                    >
                                        <option value="">Select Category</option>
                                        {adminCategories.map((cat: any) => (
                                            <option key={cat.id} value={cat.id}>
                                                {cat.title}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="featureImage" className="font-semibold text-slate-700">Feature Image</Label>
                                <input 
                                    id="interview-feature-image-file"
                                    type="file"
                                    accept="image/*"
                                    onChange={handleImageUpload}
                                    style={{ display: 'none' }}
                                    disabled={isUploading}
                                />
                                <div 
                                    onClick={() => !isUploading && document.getElementById('interview-feature-image-file')?.click()}
                                    className="w-full h-16 bg-slate-100/80 hover:bg-slate-100 border border-dashed border-slate-200 rounded-lg flex flex-col items-center justify-center cursor-pointer transition-colors p-3 gap-1"
                                >
                                    {isUploading ? (
                                        <div className="flex items-center gap-2 text-xs text-indigo-600 font-semibold">
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            <span>Uploading to S3...</span>
                                        </div>
                                    ) : (
                                        <p className="text-xs text-slate-500 font-medium">
                                            Click here to <span className="text-blue-600 underline font-semibold">upload from computer</span>
                                        </p>
                                    )}
                                </div>
                                {uploadError && (
                                    <p className="text-xs text-red-500 font-medium">{uploadError}</p>
                                )}
                                {formData.featureImage && (
                                    <div className="flex items-center gap-3 mt-1">
                                        <Input 
                                            className="h-8 text-xs font-mono text-slate-500 bg-slate-50 flex-1" 
                                            value={formData.featureImage} 
                                            onChange={(e) => setFormData({...formData, featureImage: e.target.value})} 
                                            placeholder="https://example.com/image.jpg"
                                        />
                                        <div className="h-8 w-8 rounded border border-slate-200 overflow-hidden bg-slate-50 flex-shrink-0 flex items-center justify-center">
                                            <img src={formData.featureImage} alt="Preview" className="h-full w-full object-cover" />
                                        </div>
                                    </div>
                                )}
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="keywords" className="font-semibold text-slate-700">Keywords (Comma separated)</Label>
                                <Input id="keywords" className="h-11" value={formData.keywords} onChange={(e) => setFormData({...formData, keywords: e.target.value})} placeholder="react, interview, concepts" />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="content" className="font-semibold text-slate-700">HTML Content</Label>
                                <Textarea id="content" className="min-h-[300px] font-mono text-sm leading-relaxed p-4 bg-slate-50 flex-1" value={formData.content} onChange={(e) => setFormData({...formData, content: e.target.value})} placeholder="<p>Write your question and answer content here...</p>" />
                            </div>
                        </div>
                    </div>

                    <div className="flex-shrink-0 pt-4 border-t border-slate-100 flex justify-end gap-3">
                        <Button variant="outline" onClick={handleCloseForm}>Cancel</Button>
                        <Button onClick={viewState === 'create' ? handleCreate : handleEdit} disabled={isSaving} className="bg-indigo-600 hover:bg-indigo-700 min-w-[140px]">
                            {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                            {viewState === 'create' ? 'Publish Question' : 'Save Changes'}
                        </Button>
                    </div>
                        </>
                    ) : (
                        <div className="flex-1 overflow-auto py-4 pr-2 custom-scrollbar">
                            <SEOForm
                                objectType="App\\InterviewQuestion"
                                objectId={selectedItem?.id}
                                defaultPath={`/interview-questions/${formData.slug}`}
                                defaultTitle={formData.title}
                                defaultDescription={formData.content}
                                onSaveSuccess={handleCloseForm}
                            />
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Question</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete <span className="font-bold text-slate-900">{selectedItem?.title}</span>? This action cannot be undone.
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
