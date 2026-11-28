

"use client";

import { useState, useEffect, Fragment } from "react";
import { useAdminStore } from "@/store/adminStore";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
    DialogDescription,
    DialogFooter
} from "@/components/ui/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
    ChevronLeft,
    Loader2,
    GripVertical,
    Plus,
    Edit,
    Trash2,
    Database,
    Braces,
    CheckCircle2,
    AlertCircle,
    Settings,
    FileText,
    ChevronDown,
    ChevronUp,
    Boxes
} from "lucide-react";
import * as LucideIcons from "lucide-react";
import { uploadFileToS3 } from "@/lib/admin-api";

const POPULAR_ICONS = [
    "Code", "Terminal", "Database", "Cpu", "Cloud", "Server", "Laptop", "Monitor",
    "Braces", "Boxes", "Layers", "Network", "Globe", "Workflow", "Activity", "GitBranch",
    "Github", "FolderCode", "Blocks", "Atom", "Brain", "Shield", "Key", "Lock",
    "LineChart", "BarChart2", "PieChart", "Wrench", "Settings", "Sliders", "Search",
    "FileJson", "FileCode", "FolderGit2", "Fingerprint", "Compass", "Award", "Users"
];

function IconPickerInline({ selectedIcon, onSelectIcon }: { selectedIcon: string; onSelectIcon: (name: string) => void }) {
    const [search, setSearch] = useState("");
    
    const filteredIcons = POPULAR_ICONS.filter(name => 
        name.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="space-y-2 mt-2 pt-2 border-t border-slate-100">
            <Input 
                type="text" 
                placeholder="Search icon..." 
                value={search} 
                onChange={(e) => setSearch(e.target.value)} 
                className="h-8 text-xs border-slate-200 bg-slate-50 focus:bg-white" 
            />
            <div className="grid grid-cols-8 gap-1.5 max-h-[140px] overflow-y-auto p-1 bg-slate-50/50 rounded-lg">
                {filteredIcons.map((name) => {
                    const IconComp = (LucideIcons as any)[name];
                    if (!IconComp) return null;
                    const isSelected = selectedIcon === name;
                    return (
                        <button
                            key={name}
                            type="button"
                            onClick={() => onSelectIcon(name)}
                            title={name}
                            className={`p-1.5 rounded flex items-center justify-center border hover:scale-105 transition-all cursor-pointer ${
                                isSelected 
                                    ? "bg-indigo-600 text-white border-indigo-600" 
                                    : "bg-white text-slate-600 border-slate-200 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200"
                            }`}
                        >
                            <IconComp className="h-4 w-4" />
                        </button>
                    );
                })}
                {filteredIcons.length === 0 && (
                    <div className="col-span-8 text-center py-4 text-[10px] text-slate-400 font-medium">
                        No icons matched your search
                    </div>
                )}
            </div>
        </div>
    );
}

import { SECTION_PRESETS, generateUUID } from "@/lib/section-presets";

const getTemplateData = (template: any) => {
    let courseDetails = {};
    let courseSections: any[] = [];

    if (template && template.data) {
        if (typeof template.data === 'string') {
            try {
                const parsed = JSON.parse(template.data);
                courseDetails = parsed.courseDetails || {};
                courseSections = parsed.courseSections || [];
            } catch (e) {
                console.error("Failed to parse template.data string:", e);
            }
        } else if (typeof template.data === 'object') {
            courseDetails = template.data.courseDetails || {};
            courseSections = template.data.courseSections || [];
        }
    }
    return { courseDetails, courseSections };
};

export default function CourseSections({
    courseId,
    courseTitle,
    onBack
}: {
    courseId: string;
    courseTitle: string;
    onBack: () => void;
}) {
    const {
        adminSections,
        fetchSections,
        isLoading,
        fetchCourseById,
        fetchCourseTemplates,
        fetchCourseTemplateById,
        courseSections,
        fetchCourseSections,
        createCourseSectionItem,
        updateCourseSectionItem,
        deleteCourseSectionItem,
        updateCourseSectionPositions,
        updateCourse
    } = useAdminStore();

    const [course, setCourse] = useState<any | null>(null);
    const [templateSections, setTemplateSections] = useState<any[]>([]);
    const [noTemplateError, setNoTemplateError] = useState<boolean>(false);

    // Course title edit states
    const [isEditingCourseTitle, setIsEditingCourseTitle] = useState(false);
    const [newCourseTitle, setNewCourseTitle] = useState("");
    const [isUpdatingCourseTitle, setIsUpdatingCourseTitle] = useState(false);

    const [localSections, setLocalSections] = useState<any[]>([]);
    const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
    const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
    const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [hasChanges, setHasChanges] = useState(false);

    const dropdownSections = (templateSections.length > 0 ? templateSections : adminSections).map((s: any) => {
        const resolvedId = s.id || s.sectionId || s.section_id || s.section?.id || "";
        return {
            ...s,
            id: resolvedId,
            sectionId: s.sectionId || s.section_id || resolvedId,
            section_id: s.section_id || s.sectionId || resolvedId,
            title: s.title || s.section?.title || "",
            view: s.view || s.views || s.section?.views || "default",
            section: s.section || s
        };
    });

    // Form settings states
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingSection, setEditingSection] = useState<any | null>(null);
    const [form, setForm] = useState({
        title: "",
        subTitle: "",
        sectionId: "",
        view: "",
        position: 0
    });

    // Content entry states
    const [isContentOpen, setIsContentOpen] = useState(false);
    const [selectedSection, setSelectedSection] = useState<any | null>(null);
    const [contentRows, setContentRows] = useState<any[]>([]);
    const [schemaFields, setSchemaFields] = useState<any[]>([]);

    // Operation notification states
    const [actionError, setActionError] = useState<string | null>(null);
    const [actionSuccess, setActionSuccess] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // S3 uploading states for matrix editor
    const [matrixUploading, setMatrixUploading] = useState<{ rowIdx: number, fieldName: string } | null>(null);
    const [matrixUploadError, setMatrixUploadError] = useState<string | null>(null);

    const handleMatrixImageUpload = async (rowIdx: number, fieldName: string, e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setMatrixUploading({ rowIdx, fieldName });
        setMatrixUploadError(null);

        try {
            const url = await uploadFileToS3(file, "sections");
            updateContentValue(rowIdx, fieldName, url);
        } catch (err: any) {
            console.error("Matrix S3 upload failed:", err);
            setMatrixUploadError(`[Row ${rowIdx + 1}] ${err.message || "Upload failed."}`);
        } finally {
            setMatrixUploading(null);
        }
    };

    // Delete confirm dialogue targets
    const [deleteIndex, setDeleteIndex] = useState<number | null>(null);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);

    useEffect(() => {
        const loadCourseAndSections = async () => {
            if (courseId) {
                const c = await fetchCourseById(courseId);
                if (c) {
                    setCourse(c);
                    const templateId = c.courseTemplateId || c.course_template_id;
                    await fetchCourseSections(courseId);
                    if (templateId && templateId !== "none" && templateId !== "course-template-id") {
                        // Fetch the associated template and store its sections
                        const templateRes = await fetchCourseTemplateById(templateId);
                        if (templateRes) {
                            const { courseSections: tSections } = getTemplateData(templateRes);
                            setTemplateSections(tSections || []);
                        }
                        setNoTemplateError(false);
                    } else {
                        setNoTemplateError(true);
                    }
                }
            }
        };
        loadCourseAndSections();
        fetchSections(1, 100);
        fetchCourseTemplates();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [courseId]);

    useEffect(() => {
        if (courseSections) {
            setLocalSections([...courseSections].sort((a, b) => a.position - b.position));
        }
    }, [courseSections]);

    const handleUpdateCourseTitle = async () => {
        if (!newCourseTitle.trim() || !course) return;
        setIsUpdatingCourseTitle(true);
        setActionError(null);
        setActionSuccess(null);

        const payload = {
            type: course.type || course.courseType || "Standard Course",
            title: newCourseTitle.trim(),
            subTitle: course.subTitle || course.subtitle || "",
            slug: course.slug || "",
            extraUrlTitle: course.extraUrlTitle || "Resources",
            extraUrls: course.extraUrls || "",
            categoryId: course.categoryId || course.category_id || course.category?.id || "",
            courseTemplateId: course.courseTemplateId || "",
            courseOverview: course.courseOverview || course.description || "",
            duration: course.duration || "",
            assignments: Number(course.assignments) || 0,
            liveProjects: String(course.liveProjects ?? "0"),
            downloadableResources: Number(course.downloadableResources ?? course.resources ?? 0),
            selfPacedPrice: String(course.selfPacedPrice ?? course.price ?? ""),
            liveOnlinePrice: String(course.liveOnlinePrice ?? course.livePrice ?? ""),
            youtubeDemoUrl: course.youtubeDemoUrl || course.youtubeDemo || "",
            demoVideo: course.demoVideo || "",
            previewImage: course.previewImage || "",
            syllabus: course.syllabus || "",
            rating: Number(course.rating ?? 5),
            totalReviews: Number(course.totalReviews ?? 0),
            totalLearners: Number(course.totalLearners ?? 0),
            selectedCourses: course.selectedCourses || [],
            status: course.status || "active"
        };

        const res = await updateCourse(course.id, payload);
        if (res.success) {
            setActionSuccess("Course title updated successfully!");
            const updatedCourse = await fetchCourseById(course.id);
            if (updatedCourse) {
                setCourse(updatedCourse);
            }
            setIsEditingCourseTitle(false);
            setTimeout(() => setActionSuccess(null), 3000);
        } else {
            setActionError(res.message || "Failed to update course title.");
        }
        setIsUpdatingCourseTitle(false);
    };

    // Drag-and-Drop Sort Matrix Triggers
    const handleDragStart = (e: React.DragEvent, index: number) => {
        setDraggedIndex(index);
        e.dataTransfer.effectAllowed = "move";
    };

    const handleDragEnter = (e: React.DragEvent, index: number) => {
        e.preventDefault();
        if (draggedIndex !== null && draggedIndex !== index) setDragOverIndex(index);
    };

    const handleDragLeave = (e: React.DragEvent, index: number) => {
        if (dragOverIndex === index) setDragOverIndex(null);
    };

    const handleDrop = (e: React.DragEvent, index: number) => {
        e.preventDefault();
        setDragOverIndex(null);
        if (draggedIndex === null || draggedIndex === index) return;

        const sectionsClone = [...localSections];
        const targetItem = sectionsClone[draggedIndex];
        sectionsClone.splice(draggedIndex, 1);
        sectionsClone.splice(index, 0, targetItem);

        const updatedPositionsList = sectionsClone.map((sec, idx) => ({ ...sec, position: idx }));
        setLocalSections(updatedPositionsList);
        setDraggedIndex(null);
        setHasChanges(true);
    };

    const handleSavePositions = async () => {
        setIsSaving(true);
        setActionError(null);
        setActionSuccess(null);

        const positions = localSections.map((sec, idx) => ({
            id: sec.id,
            position: idx
        }));
        const ok = await updateCourseSectionPositions(courseId, positions);
        if (ok) {
            setHasChanges(false);
            setActionSuccess("Sorting alignment layout preserved perfectly!");
            setTimeout(() => setActionSuccess(null), 3000);
        } else {
            setActionError("Failed to update layout positioning changes.");
        }
        setIsSaving(false);
    };

    const openCreate = () => {
        setEditingSection(null);
        setActionError(null);
        setActionSuccess(null);
        const baselineDef = dropdownSections[0];
        setForm({
            title: baselineDef ? baselineDef.title : "",
            subTitle: baselineDef ? (baselineDef.subTitle || baselineDef.subtitle || "") : "",
            sectionId: baselineDef ? baselineDef.id : "",
            view: baselineDef ? (baselineDef.view || baselineDef.section?.views || "default").split("|")[0] : "default",
            position: localSections.length
        });
        setIsFormOpen(true);
    };

    const openEdit = (sec: any) => {
        setEditingSection(sec);
        setActionError(null);
        setActionSuccess(null);
        setForm({
            title: sec.title || "",
            subTitle: sec.subTitle || sec.subtitle || "",
            sectionId: sec.section?.id || sec.section_id || "",
            view: sec.view || "default",
            position: sec.position || 0
        });
        setIsFormOpen(true);
    };

    const handleTemplateChange = (secId: string) => {
        const matched = dropdownSections.find(s => s.id === secId);
        if (matched) {
            setForm(prev => ({
                ...prev,
                sectionId: secId,
                title: matched.title || "",
                subTitle: matched.subTitle || matched.subtitle || "",
                view: (matched.view || matched.section?.views || "default").split("|")[0]
            }));
        }
    };

    const removeContentRow = (idx: number) => {
        setContentRows(prev => prev.filter((_, i) => i !== idx));
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setActionError(null);
        setActionSuccess(null);
        setIsSubmitting(true);

        if (editingSection) {
            const targetSectionId = editingSection.id || editingSection.sectionId || editingSection.section_id || editingSection.section?.id;
            const res = await updateCourseSectionItem(targetSectionId, {
                title: form.title,
                subTitle: form.subTitle,
                view: form.view
            } as any);
            setIsSubmitting(false);

            if (res.success) {
                setActionSuccess('Row item text matrices updated!');
                await fetchCourseById(courseId); // ✅ actually refreshes sections
                setTimeout(() => {
                    setIsFormOpen(false);
                    setActionSuccess(null);
                }, 1200);
            } else {
                setActionError(res.message || "Failed to adjust layout structure elements.");
            }
        } else {
            const matched = dropdownSections.find(s => s.id === form.sectionId);
            const baselineSectionId = matched?.section?.id || matched?.section_id || matched?.sectionId || matched?.id || form.sectionId;
            const payload = {
                courseId: courseId,
                course_id: courseId,
                sectionId: baselineSectionId,
                section_id: baselineSectionId,
                title: form.title,
                subTitle: form.subTitle,
                view: form.view,
                content: "[]",
                position: form.position,
                section: matched?.section ? {
                    id: matched.section.id || baselineSectionId,
                    section_id: matched.section.section_id || baselineSectionId,
                    title: matched.section.title || matched.title,
                    code: matched.section.code || "",
                    views: matched.section.views || matched.view || "title-description",
                    fields: typeof matched.section.fields === 'string' 
                        ? matched.section.fields 
                        : JSON.stringify(matched.section.fields || [])
                } : null
            };
            const res = await createCourseSectionItem(payload);
            setIsSubmitting(false);

            if (res.success) {
                setActionSuccess("Section layout configuration applied successfully!");
                await fetchCourseSections(courseId);
                setTimeout(() => {
                    setIsFormOpen(false);
                    setActionSuccess(null);
                }, 1200);
            } else {
                setActionError(res.message || "Failed to adjust layout structure elements.");
            }
        }
    };

    const openContentEditor = (sec: any) => {
        setSelectedSection(sec);
        setActionError(null);
        setActionSuccess(null);

        let parsedRows: any[] = [];
        if (sec.content) {
            if (typeof sec.content === 'object') {
                parsedRows = Array.isArray(sec.content) ? sec.content : [];
            } else {
                try {
                    parsedRows = JSON.parse(sec.content);
                } catch {
                    parsedRows = [];
                }
            }
        }
        setContentRows(parsedRows);

        let parsedFields: any[] = [];
        const targetSchemaFields = sec.section?.fields;
        if (targetSchemaFields) {
            try {
                parsedFields = typeof targetSchemaFields === 'string' ? JSON.parse(targetSchemaFields) : targetSchemaFields;
            } catch {
                parsedFields = [];
            }
        }

        if (!Array.isArray(parsedFields) || parsedFields.length === 0) {
            const matchedPreset = SECTION_PRESETS.find(p => p.view === sec.view);
            if (matchedPreset && matchedPreset.fields) {
                try {
                    parsedFields = typeof matchedPreset.fields === 'string' 
                        ? JSON.parse(matchedPreset.fields) 
                        : matchedPreset.fields;
                } catch (e) {
                    console.error("Failed to parse matchedPreset fields:", e);
                }
            }
        }

        if (!Array.isArray(parsedFields) || parsedFields.length === 0) {
            parsedFields = [
                { label: "Item Title", name: "itemTitle", type: "text" },
                { label: "Item Description", name: "itemDescription", type: "textarea" }
            ];
        }
        setSchemaFields(parsedFields);
        setIsContentOpen(true);
    };

    const addContentRow = () => {
        const newRowObj: any = {};
        schemaFields.forEach(f => { newRowObj[f.name] = ""; });
        setContentRows(prev => [...prev, newRowObj]);
    };

    const updateContentValue = (rowIdx: number, fieldName: string, value: string) => {
        const rowsClone = [...contentRows];
        rowsClone[rowIdx] = { ...rowsClone[rowIdx], [fieldName]: value };
        setContentRows(rowsClone);
    };

    const handleSaveContent = async () => {
        if (!selectedSection) return;
        setActionError(null);
        setActionSuccess(null);
        setIsSubmitting(true);

        const targetSectionId = selectedSection.id || selectedSection.sectionId || selectedSection.section_id || selectedSection.section?.id;
        const res = await updateCourseSectionItem(targetSectionId, {
            content: JSON.stringify(contentRows)
        });
        setIsSubmitting(false);

        if (res.success) {
            setActionSuccess("Row item text matrices updated!");
            await fetchCourseSections(courseId);
            setTimeout(() => {
                setIsContentOpen(false);
                setActionSuccess(null);
            }, 1200);
        } else {
            setActionError(res.message || "Failed to store data elements row configurations.");
        }
    };

    const confirmDelete = async () => {
        if (deleteIndex === null) return;
        setIsSubmitting(true);

        const targetSec = localSections[deleteIndex];
        const targetSectionId = targetSec.id || targetSec.sectionId || targetSec.section_id || targetSec.section?.id;
        const res = await deleteCourseSectionItem(targetSectionId);
        setIsSubmitting(false);
        setIsDeleteOpen(false);

        if (res.success) {
           await fetchCourseById(courseId);
            setDeleteIndex(null);
        } else {
            setActionError(res.message || "Failed to strip selected workspace widget node.");
        }
    };

    if (!course) {
        return (
            <div className="flex items-center justify-center min-h-[60vh] px-4">
                <Loader2 className="h-8 w-8 text-indigo-600 animate-spin" />
            </div>
        );
    }

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="outline" size="icon" onClick={onBack} className="h-10 w-10 border-slate-200">
                        <ChevronLeft className="h-5 w-5 text-slate-600" />
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                            Widgets Architecture Map:{" "}
                            {isEditingCourseTitle ? (
                                <div className="flex items-center gap-2">
                                    <Input
                                        type="text"
                                        value={newCourseTitle}
                                        onChange={(e) => setNewCourseTitle(e.target.value)}
                                        className="h-8 py-1 px-2 font-bold text-slate-900 border-slate-300 w-64 text-sm"
                                        placeholder="Enter course title"
                                        required
                                    />
                                    <Button
                                        type="button"
                                        size="sm"
                                        onClick={handleUpdateCourseTitle}
                                        disabled={isUpdatingCourseTitle}
                                        className="h-8 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs"
                                    >
                                        {isUpdatingCourseTitle ? <Loader2 className="h-3 w-3 animate-spin" /> : "Save"}
                                    </Button>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() => setIsEditingCourseTitle(false)}
                                        className="h-8 text-xs border-slate-200"
                                    >
                                        Cancel
                                    </Button>
                                </div>
                            ) : (
                                <span className="text-indigo-600 flex items-center gap-2">
                                    {course ? course.title : courseTitle}
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-6 w-6 text-slate-400 hover:text-indigo-600"
                                        onClick={() => {
                                            setNewCourseTitle(course ? course.title : courseTitle);
                                            setIsEditingCourseTitle(true);
                                        }}
                                    >
                                        <Edit className="h-3.5 w-3.5" />
                                    </Button>
                                </span>
                            )}
                        </h1>
                        <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-400">
                            <span>Template Association:</span>
                            {course.courseTemplateId && course.courseTemplateId !== "none" && course.courseTemplateId !== "course-template-id" ? (
                                <Badge variant="outline" className="font-mono text-[10px] text-indigo-600 bg-indigo-50/50">
                                    {course.courseTemplateId}
                                </Badge>
                            ) : (
                                <Badge variant="outline" className="font-semibold text-[10px] text-amber-600 bg-amber-50/50 border-amber-200">
                                    Custom Layout (No Template)
                                </Badge>
                            )}
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    {hasChanges && (
                        <Button onClick={handleSavePositions} disabled={isSaving} className="bg-emerald-600 hover:bg-emerald-700 font-semibold text-xs h-9">
                            {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null} Save Arrangement Sorting
                        </Button>
                    )}
                    <Button onClick={openCreate} className="bg-indigo-600 hover:bg-indigo-700 font-semibold text-xs h-9 gap-1.5">
                        <Plus className="h-4 w-4" /> Attach Layout Block
                    </Button>
                </div>
            </div>

            {actionError && (
                <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl flex items-center gap-3 text-sm">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span className="whitespace-pre-line">{actionError}</span>
                </div>
            )}

            {actionSuccess && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-600 px-4 py-3 rounded-xl flex items-center gap-3 text-sm">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{actionSuccess}</span>
                </div>
            )}

            <Card className="border border-slate-100 shadow-sm bg-white overflow-hidden rounded-xl">
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-slate-50/60">
                            <TableRow className="border-b border-slate-100">
                                <TableHead className="w-12 px-6"></TableHead>
                                <TableHead className="w-10"></TableHead>
                                <TableHead className="font-semibold text-slate-700 text-xs py-3">Widget Label Name</TableHead>
                                <TableHead className="font-semibold text-slate-700 text-xs py-3">Render Layout View</TableHead>
                                <TableHead className="font-semibold text-slate-700 text-xs py-3">Active Dataset Records</TableHead>
                                <TableHead className="font-semibold text-slate-700 text-right px-6 py-3">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {localSections.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center py-12 text-slate-400">
                                        <AlertCircle className="h-8 w-8 mx-auto mb-2 text-slate-300 animate-pulse" />
                                        <p className="text-sm font-semibold text-slate-600">No sections attached to this course yet.</p>
                                        <p className="text-xs text-slate-400 mt-1">Click "Attach Layout Block" to add your first section.</p>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                localSections.map((sec, index) => {
                                    let totalRecords = 0;
                                    try {
                                        const parsed = typeof sec.content === 'string' ? JSON.parse(sec.content || "[]") : sec.content;
                                        if (Array.isArray(parsed)) totalRecords = parsed.length;
                                    } catch { }

                                    const isExpanded = !!expandedSections[sec.id || `sec-${index}`];

                                    return (
                                        <Fragment key={index}>
                                            <TableRow
                                                draggable
                                                onDragStart={(e) => handleDragStart(e, index)}
                                                onDragOver={(e) => e.preventDefault()}
                                                onDragEnter={(e) => handleDragEnter(e, index)}
                                                onDragLeave={(e) => handleDragLeave(e, index)}
                                                onDrop={(e) => handleDrop(e, index)}
                                                className={`border-b border-slate-50 transition-colors cursor-move ${dragOverIndex === index ? "bg-indigo-50/40" : "hover:bg-slate-50/20"}`}
                                            >
                                                <TableCell className="w-12 px-6"><GripVertical className="h-4 w-4 text-slate-400" /></TableCell>
                                                <TableCell className="w-10">
                                                    <Button
                                                        variant="ghost" size="icon" className="h-7 w-7 text-slate-400"
                                                        onClick={() => setExpandedSections(p => ({ ...p, [sec.id || `sec-${index}`]: !isExpanded }))}
                                                    >
                                                        {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                                                    </Button>
                                                </TableCell>
                                                <TableCell className="font-bold text-slate-900 text-xs">{sec.title}</TableCell>
                                                <TableCell><Badge variant="outline" className="font-mono text-[10px] text-indigo-600 bg-indigo-50/50">{sec.view}</Badge></TableCell>
                                                <TableCell className="text-xs text-slate-500 font-bold">{totalRecords} entries populated</TableCell>
                                                <TableCell className="text-right px-6 py-3">
                                                    <Button variant="outline" size="sm" onClick={() => openContentEditor(sec)} className="h-8 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 mr-1.5 gap-1 shadow-sm">
                                                        <Braces className="h-3.5 w-3.5" /> Configure Row Data
                                                    </Button>
                                                    <Button variant="outline" size="icon" onClick={() => openEdit(sec)} className="h-8 w-8 text-slate-600 mr-1.5"><Edit className="h-3.5 w-3.5" /></Button>
                                                    <Button variant="outline" size="icon" onClick={() => { setDeleteIndex(index); setIsDeleteOpen(true); }} className="h-8 w-8 text-red-500"><Trash2 className="h-3.5 w-3.5" /></Button>
                                                </TableCell>
                                            </TableRow>

                                            {isExpanded && (
                                                <TableRow className="bg-slate-50/30">
                                                    <TableCell colSpan={6} className="px-14 py-4">
                                                        <div className="bg-white border border-slate-100 rounded-xl p-4 space-y-2 text-xs text-slate-600 shadow-inner">
                                                            <span className="font-bold text-slate-700 block mb-1">Raw Content Object Blueprint Schema:</span>
                                                            <pre className="font-mono text-[10px] p-2 bg-slate-50 rounded-lg max-h-32 overflow-y-auto break-all whitespace-pre-wrap">{sec.content || "[]"}</pre>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </Fragment>
                                    );
                                })
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* HEADER CREATION / EDIT DIALOG */}
            <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                <DialogContent className="max-w-xl w-[90vw] rounded-2xl">
                    <DialogHeader>
                        <DialogTitle className="text-sm font-bold text-slate-900">
                            {editingSection ? "Adjust Widget Configuration Labels" : "Attach New UI Layout Widget Section"}
                        </DialogTitle>
                    </DialogHeader>

                    <form onSubmit={handleFormSubmit} className="space-y-4 py-2">
                        {!editingSection && (
                            <div className="space-y-1.5 flex flex-col">
                                <Label className="text-xs font-bold text-slate-700">Baseline Widget Template Reference</Label>
                                <select 
                                    value={form.sectionId} 
                                    onChange={(e) => handleTemplateChange(e.target.value)}
                                    className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <option value="" disabled>Select Global Component Node Schema Definition</option>
                                    {dropdownSections.map((s, idx) => {
                                        const sId = s.id;
                                        return (
                                            <option key={`${sId}-${idx}`} value={sId}>
                                                {s.title} {s.section?.code ? `(${s.section.code})` : ""}
                                            </option>
                                        );
                                    })}
                                </select>
                            </div>
                        )}

                        <div className="space-y-1.5 flex flex-col">
                            <Label className="text-xs font-bold text-slate-700">Custom UI Header Label Title</Label>
                            <Input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="h-10 text-xs font-semibold" required />
                        </div>

                        <div className="space-y-1.5 flex flex-col">
                            <Label className="text-xs font-bold text-slate-700">Custom UI Header Subtitle / Description</Label>
                            <Textarea value={form.subTitle} onChange={(e) => setForm({ ...form, subTitle: e.target.value })} className="text-xs font-semibold h-20 border-slate-200 bg-white" placeholder="Section subtitle or description (optional)" />
                        </div>

                        <div className="space-y-1.5 flex flex-col">
                            <Label className="text-xs font-bold text-slate-700">Display Component Rendering Formats</Label>
                            <select 
                                value={form.view} 
                                onChange={(e) => setForm({ ...form, view: e.target.value })}
                                className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <option value="" disabled>Select UI Layout Pipe Route Mode</option>
                                {(() => {
                                    const matchedSelected = dropdownSections.find(s => s.id === form.sectionId);
                                    const resolvedSecId = matchedSelected?.section?.id || matchedSelected?.section_id || matchedSelected?.sectionId || matchedSelected?.id || form.sectionId;

                                    const adminDef = adminSections.find(s => 
                                        s.id === resolvedSecId || 
                                        s.id === editingSection?.section?.id || 
                                        s.id === editingSection?.section_id || 
                                        s.id === editingSection?.sectionId ||
                                        (s.code && editingSection?.section?.code && s.code === editingSection.section.code)
                                    );

                                    const currentDef = dropdownSections.find(s => 
                                        s.id === form.sectionId ||
                                        s.section_id === resolvedSecId || 
                                        s.sectionId === resolvedSecId || 
                                        s.section?.id === resolvedSecId
                                    );

                                    const viewsStr = (
                                        adminDef?.views || 
                                        editingSection?.section?.views || 
                                        currentDef?.section?.views || 
                                        currentDef?.view || 
                                        editingSection?.view ||
                                        "title-description"
                                    ) as string;

                                    const viewsList = Array.from(new Set(
                                        viewsStr.split("|")
                                            .map(v => v.trim())
                                            .filter(Boolean)
                                    ));

                                    if (form.view && !viewsList.includes(form.view)) {
                                        viewsList.push(form.view);
                                    }

                                    return viewsList.map((v: string) => (
                                        <option key={v} value={v}>
                                            {v}
                                        </option>
                                    ));
                                })()}
                            </select>
                        </div>

                        <DialogFooter className="pt-4 border-t border-slate-50">
                            <Button type="button" variant="outline" size="sm" onClick={() => setIsFormOpen(false)}>Cancel</Button>
                            <Button type="submit" size="sm" className="bg-indigo-600 text-white font-bold px-4" disabled={isSubmitting}>
                                {isSubmitting ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : null} Apply Setup Properties
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* DATA RECORDS CONTEXT EDITOR MODAL */}
            <Dialog open={isContentOpen} onOpenChange={setIsContentOpen}>
                <DialogContent className="!max-w-none w-3/4 h-[92vh] max-h-[92vh] flex flex-col rounded-2xl">
                    <DialogHeader className="flex-shrink-0">
                        <DialogTitle className="text-lg font-bold text-slate-900">Dynamic Fields Content Entry Matrix: {selectedSection?.title}</DialogTitle>
                    </DialogHeader>

                    <div className="flex-1 overflow-y-auto space-y-4 py-4 pr-1">
                        <div className="flex justify-between items-center bg-slate-50 p-3 rounded-xl border border-slate-200">
                            <span className="text-xs font-bold text-indigo-700 font-mono">Target Form Keys: {schemaFields.map(f => `${f.label}`).join(", ")}</span>
                            <Button type="button" size="sm" onClick={addContentRow} className="bg-indigo-600 text-white text-xs font-bold h-8 px-3 rounded-lg">
                                <Plus className="h-3.5 w-3.5 mr-1" /> Add Matrix Data Row
                            </Button>
                        </div>

                        <div className="space-y-4">
                            {contentRows.map((row, rowIdx) => (
                                <div key={rowIdx} className="bg-white p-4 border border-slate-200 rounded-xl relative group shadow-sm">
                                    <div className="absolute top-4 right-4 flex items-center gap-2">
                                        <Badge className="bg-slate-100 text-slate-600 text-[10px] font-bold border border-slate-100">Dataset Row Item #{rowIdx + 1}</Badge>
                                        <Button type="button" variant="ghost" size="icon" onClick={() => removeContentRow(rowIdx)} className="h-7 w-7 text-red-500 hover:bg-red-50"><Trash2 className="h-4 w-4" /></Button>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4 mt-2 pr-12">
                                        {schemaFields.map((field) => {
                                            const val = row[field.name] || "";
                                            const isRichBlock = field.type === 'textarea' || field.type === 'richText';

                                            if (field.name === 'week_label') {
                                                return (
                                                    <div key={field.name} className="space-y-1">
                                                        <Label className="text-[11px] font-bold text-slate-600">{field.label}</Label>
                                                        <Select value={val} onValueChange={(v) => updateContentValue(rowIdx, field.name, v)}>
                                                            <SelectTrigger className="h-9 text-xs border-slate-200 bg-white font-medium">
                                                                <SelectValue placeholder="Select Week Label" />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                <SelectItem value="Weekday">Weekday</SelectItem>
                                                                <SelectItem value="Weekend">Weekend</SelectItem>
                                                            </SelectContent>
                                                        </Select>
                                                    </div>
                                                );
                                            }

                                            if (field.name === 'time') {
                                                const timePresets = [
                                                    "7:00 AM IST",
                                                    "7:30 AM IST",
                                                    "8:00 AM IST",
                                                    "9:00 AM IST",
                                                    "10:00 AM IST",
                                                    "6:00 PM IST",
                                                    "7:00 PM IST",
                                                    "7:30 PM IST",
                                                    "8:00 PM IST",
                                                    "8:30 PM IST",
                                                    "9:00 PM IST",
                                                    "10:00 PM IST",
                                                    "7:00 AM – 9:00 AM IST",
                                                    "10:00 AM – 1:00 PM IST"
                                                ];
                                                const isPreset = timePresets.includes(val) || val === "";
                                                const selectVal = isPreset ? val : "custom";

                                                return (
                                                    <div key={field.name} className="space-y-1">
                                                        <Label className="text-[11px] font-bold text-slate-600">{field.label}</Label>
                                                        <Select 
                                                            value={selectVal} 
                                                            onValueChange={(v) => {
                                                                if (v === "custom") {
                                                                    updateContentValue(rowIdx, field.name, "Custom Time IST");
                                                                } else {
                                                                    updateContentValue(rowIdx, field.name, v);
                                                                }
                                                            }}
                                                        >
                                                            <SelectTrigger className="h-9 text-xs border-slate-200 bg-white font-medium">
                                                                <SelectValue placeholder="Select Cohort Time" />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                {timePresets.map((opt) => (
                                                                    <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                                                                ))}
                                                                <SelectItem value="custom">✏️ Other / Custom Time...</SelectItem>
                                                            </SelectContent>
                                                        </Select>
                                                        {!isPreset && (
                                                            <Input 
                                                                type="text"
                                                                value={val === "Custom Time IST" ? "" : val}
                                                                onChange={(e) => updateContentValue(rowIdx, field.name, e.target.value)}
                                                                className="h-9 text-xs border-slate-200 font-medium mt-1.5"
                                                                placeholder="Enter custom timing (e.g. 5:30 AM IST)"
                                                                autoFocus
                                                            />
                                                        )}
                                                    </div>
                                                );
                                            }

                                            const isLogoField = 
                                                field.name.toLowerCase().includes('logo') || 
                                                field.name.toLowerCase().includes('image') ||
                                                field.name.toLowerCase().includes('icon') ||
                                                field.label.toLowerCase().includes('logo') ||
                                                field.label.toLowerCase().includes('image');

                                            if (isLogoField) {
                                                const isUploadingThisField = matrixUploading?.rowIdx === rowIdx && matrixUploading?.fieldName === field.name;
                                                const isLucideIcon = val && !val.startsWith('http') && !val.startsWith('/') && !val.includes('.');
                                                const IconComponent = isLucideIcon ? (LucideIcons as any)[val] : null;

                                                return (
                                                    <div key={field.name} className="space-y-3 col-span-2 bg-slate-50/50 p-3 rounded-xl border border-slate-200/60">
                                                        <div className="flex justify-between items-center">
                                                            <Label className="text-[11px] font-bold text-slate-700">{field.label}</Label>
                                                            <div className="flex gap-1 bg-slate-200/80 p-0.5 rounded-lg">
                                                                <button 
                                                                    type="button" 
                                                                    onClick={() => {
                                                                        if (isLucideIcon) updateContentValue(rowIdx, field.name, "");
                                                                    }}
                                                                    className={`text-[9px] font-bold px-2 py-1 rounded-md transition-all cursor-pointer ${!isLucideIcon ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                                                                >
                                                                    Local S3 File / URL
                                                                </button>
                                                                <button 
                                                                    type="button" 
                                                                    onClick={() => {
                                                                        if (!isLucideIcon) updateContentValue(rowIdx, field.name, "Code");
                                                                    }}
                                                                    className={`text-[9px] font-bold px-2 py-1 rounded-md transition-all cursor-pointer ${isLucideIcon ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                                                                >
                                                                    Icon Library
                                                                </button>
                                                            </div>
                                                        </div>

                                                        {!isLucideIcon ? (
                                                            <div className="space-y-2">
                                                                <div className="flex gap-2 items-center">
                                                                    <Input 
                                                                        type="text" 
                                                                        value={val} 
                                                                        onChange={(e) => updateContentValue(rowIdx, field.name, e.target.value)} 
                                                                        className="h-9 text-xs border-slate-200 bg-white font-medium flex-1" 
                                                                        placeholder={`Paste ${field.label} URL...`} 
                                                                    />
                                                                    {val && (
                                                                        <div className="h-9 w-9 rounded border border-slate-200 overflow-hidden bg-white flex-shrink-0 flex items-center justify-center">
                                                                            <img src={val} alt="Preview" className="h-full w-full object-cover" />
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                <div className="flex flex-col gap-1">
                                                                    <Input 
                                                                        type="file" 
                                                                        accept="image/*"
                                                                        disabled={isUploadingThisField}
                                                                        onChange={(e) => handleMatrixImageUpload(rowIdx, field.name, e)} 
                                                                        className="h-9 border-slate-200 bg-white text-xs cursor-pointer file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-[10px] file:font-semibold file:bg-indigo-50 file:text-indigo-600 hover:file:bg-indigo-100"
                                                                    />
                                                                    {isUploadingThisField && (
                                                                        <div className="flex items-center gap-2 text-[10px] text-indigo-600 font-medium">
                                                                            <Loader2 className="h-3 w-3 animate-spin" />
                                                                            <span>Uploading logo to S3...</span>
                                                                        </div>
                                                                    )}
                                                                    {matrixUploadError && matrixUploadError.startsWith(`[Row ${rowIdx + 1}]`) && (
                                                                        <div className="text-[10px] text-red-500 font-medium">
                                                                            {matrixUploadError}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            <div className="space-y-2 bg-white p-3 rounded-lg border border-slate-100">
                                                                <div className="flex gap-3 items-center">
                                                                    <div className="h-10 w-10 rounded border border-indigo-100 bg-indigo-50 flex-shrink-0 flex items-center justify-center text-indigo-600">
                                                                        {IconComponent ? <IconComponent className="h-6 w-6" /> : <Boxes className="h-6 w-6" />}
                                                                    </div>
                                                                    <div className="flex-1">
                                                                        <div className="text-xs font-bold text-slate-800">Selected Icon: <span className="font-mono text-indigo-600 font-bold">{val || 'None'}</span></div>
                                                                        <div className="text-[10px] text-slate-400">Search and pick an icon below</div>
                                                                    </div>
                                                                </div>
                                                                
                                                                <IconPickerInline 
                                                                    selectedIcon={val} 
                                                                    onSelectIcon={(iconName) => updateContentValue(rowIdx, field.name, iconName)} 
                                                                />
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            }

                                            return (
                                                <div key={field.name} className={`space-y-1 ${isRichBlock ? 'col-span-2' : ''}`}>
                                                    <Label className="text-[11px] font-bold text-slate-600">{field.label}</Label>
                                                    {isRichBlock ? (
                                                        <Textarea value={val} onChange={(e) => updateContentValue(rowIdx, field.name, e.target.value)} className="text-xs h-16 border-slate-200" placeholder={`Enter ${field.label}...`} />
                                                    ) : (
                                                        <Input 
                                                            type={field.type === 'date' ? 'date' : 'text'} 
                                                            value={val} 
                                                            onChange={(e) => updateContentValue(rowIdx, field.name, e.target.value)} 
                                                            className="h-9 text-xs border-slate-200 font-medium" 
                                                            placeholder={`Enter ${field.label}...`} 
                                                        />
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                            {contentRows.length > 0 && (
                                <div className="flex justify-center pt-2">
                                    <Button 
                                        type="button" 
                                        onClick={addContentRow} 
                                        variant="outline"
                                        className="border-dashed border-indigo-300 hover:border-indigo-500 text-indigo-600 hover:text-indigo-800 text-xs font-bold w-full py-6 flex items-center justify-center gap-2 rounded-xl bg-indigo-50/20 hover:bg-indigo-50/50 transition-all cursor-pointer"
                                    >
                                        <Plus className="h-4 w-4" /> Add Next Matrix Data Row Item
                                    </Button>
                                </div>
                            )}
                        </div>
                    </div>

                    <DialogFooter className="flex-shrink-0 pt-4 border-t border-slate-100">
                        <Button type="button" variant="outline" size="sm" onClick={() => setIsContentOpen(false)}>Cancel</Button>
                        <Button type="button" onClick={handleSaveContent} size="sm" className="bg-indigo-600 text-white font-bold" disabled={isSubmitting}>
                            {isSubmitting ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : null} Persist Document Changes
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* CONFIRM CONTEXT RECORD REMOVAL DIALOG */}
            <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader><DialogTitle className="text-sm font-bold text-slate-900">Remove Layout Section Node</DialogTitle></DialogHeader>
                    <DialogDescription className="text-xs text-slate-400 leading-relaxed">Are you certain you want to clear this block element? Its content rows data list configuration will be wiped completely from this course blueprint model sheet array loop structure.</DialogDescription>
                    <DialogFooter className="gap-2 mt-2">
                        <Button variant="outline" size="sm" onClick={() => setIsDeleteOpen(false)}>Cancel</Button>
                        <Button className="bg-red-600 text-white text-xs font-bold px-4" size="sm" disabled={isSubmitting} onClick={confirmDelete}>Confirm Strip Node</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}