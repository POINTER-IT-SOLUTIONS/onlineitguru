"use client";

import { 
    Plus, 
    Loader2, 
    FileText, 
    ChevronLeft, 
    ChevronRight, 
    Calendar, 
    Edit, 
    Trash2, 
    ArrowLeft, 
    Bold, 
    Italic, 
    Strikethrough, 
    Link as LinkIcon, 
    Image as ImageIcon, 
    List, 
    ListOrdered, 
    Undo, 
    Redo,
    AlignLeft,
    AlignCenter,
    AlignRight,
    AlignJustify,
    Indent,
    Outdent,
    HelpCircle,
    X,
    ChevronDown,
    Palette,
    PaintBucket,
    Type,
    Baseline,
    Underline as LucideUnderline,
    Video,
    Search
} from "lucide-react";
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
import { useEffect, useState, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import Highlight from "@tiptap/extension-highlight";
import { TextStyle } from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import Link from "@tiptap/extension-link";
import TiptapImage from "@tiptap/extension-image";
import SEOForm from "./SEOForm";
import { uploadFileToS3 } from "@/lib/admin-api";
import { triggerRevalidation } from "@/lib/revalidate-client";

import { Node } from '@tiptap/core';

const VideoExtension = Node.create({
  name: 'video',
  group: 'block',
  selectable: true,
  draggable: true,
  atom: true,

  addAttributes() {
    return {
      src: { default: null },
      controls: { default: true },
      class: { default: 'w-full rounded-2xl border border-slate-200 my-6 max-h-[500px] shadow-sm' },
      style: { default: 'background: black;' }
    };
  },

  parseHTML() {
    return [{ tag: 'video' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['video', HTMLAttributes];
  }
});

const IframeExtension = Node.create({
  name: 'iframe',
  group: 'block',
  selectable: true,
  draggable: true,
  atom: true,

  addAttributes() {
    return {
      src: { default: null },
      width: { default: '100%' },
      height: { default: '450' },
      frameborder: { default: '0' },
      allowfullscreen: { default: 'true' },
      allow: { default: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture' },
      class: { default: 'w-full h-full' }
    };
  },

  parseHTML() {
    return [{ tag: 'iframe' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['iframe', HTMLAttributes];
  }
});

export default function PostManagement() {
    const { 
        adminContent, 
        contentPagination, 
        fetchContentList, 
        createContentItem, 
        updateContentItem, 
        deleteContentItem, 
        isLoading,
        adminCategories,
        fetchCategories
    } = useAdminStore();
    
    const [viewState, setViewState] = useState<'list' | 'create' | 'edit'>('list');
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [selectedPost, setSelectedPost] = useState<any>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [activeMainTab, setActiveMainTab] = useState<'general' | 'seo'>('general');
    const [isUploading, setIsUploading] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [isEditorImageUploading, setIsEditorImageUploading] = useState(false);
    const [editorImageUploadError, setEditorImageUploadError] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [page, setPage] = useState(1);


    const handleEditorImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsEditorImageUploading(true);
        setEditorImageUploadError(null);

        try {
            const url = await uploadFileToS3(file, "blogs/editor");
            setImageData(prev => ({ ...prev, src: url }));
        } catch (err: any) {
            console.error("Editor S3 upload failed:", err);
            setEditorImageUploadError(err.message || "Failed to upload image. Please try again.");
        } finally {
            setIsEditorImageUploading(false);
        }
    };

    const [videoModalOpen, setVideoModalOpen] = useState(false);
    const [videoData, setVideoData] = useState({
        src: "",
        type: "url" as "url" | "upload"
    });
    const [isVideoUploading, setIsVideoUploading] = useState(false);
    const [videoUploadError, setVideoUploadError] = useState<string | null>(null);

    const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsVideoUploading(true);
        setVideoUploadError(null);

        try {
            const url = await uploadFileToS3(file, "blogs/videos");
            setVideoData(prev => ({ ...prev, src: url }));
        } catch (err: any) {
            console.error("Video S3 upload failed:", err);
            setVideoUploadError(err.message || "Failed to upload video. Please try again.");
        } finally {
            setIsVideoUploading(false);
        }
    };

    const [formData, setFormData] = useState({
        title: "",
        slug: "",
        content: "",
        featureImage: "",
        categoryId: "",
        keywords: "",
        publishedAt: ""
    });

    // Dropdown open state
    const [activeDropdown, setActiveDropdown] = useState<'format' | 'color' | 'highlight' | 'file' | 'edit' | 'view' | 'insert' | 'formatMenu' | 'tools' | 'table' | 'help' | null>(null);

    // Link modal states
    const [linkModalOpen, setLinkModalOpen] = useState(false);
    const [linkData, setLinkData] = useState({
        url: "",
        text: "",
        title: "",
        target: "_self"
    });

    // Source code modal states
    const [sourceModalOpen, setSourceModalOpen] = useState(false);
    const [sourceHtml, setSourceHtml] = useState("");

    // Word count modal states
    const [wordCountModalOpen, setWordCountModalOpen] = useState(false);

    // Help modal states
    const [helpModalOpen, setHelpModalOpen] = useState(false);

    // Image modal states
    const [imageModalOpen, setImageModalOpen] = useState(false);
    const [imageData, setImageData] = useState({
        src: "",
        alt: "",
        width: "",
        height: "",
        lockAspectRatio: true
    });

    const textColors = [
        { name: 'Black', value: '#000000' },
        { name: 'Red', value: '#e03e2d' },
        { name: 'Orange', value: '#e5893d' },
        { name: 'Yellow', value: '#f1c40f' },
        { name: 'Green', value: '#2dc26b' },
        { name: 'Blue', value: '#3598db' },
        { name: 'Purple', value: '#9b59b6' },
        { name: 'Grey', value: '#7e8c8d' },
        { name: 'Light Red', value: '#f8a5c2' },
        { name: 'Light Blue', value: '#85e7ff' },
        { name: 'White', value: '#ffffff' }
    ];

    const highlightColors = [
        { name: 'Yellow', value: '#f1c40f' },
        { name: 'Green', value: '#2dc26b' },
        { name: 'Blue', value: '#3598db' },
        { name: 'Pink', value: '#f8a5c2' },
        { name: 'Grey', value: '#7e8c8d' },
        { name: 'Light Green', value: '#2befb3' },
        { name: 'Light Yellow', value: '#fff4a3' }
    ];

    // Initialize Tiptap Editor instance
    const editor = useEditor({
        extensions: [
            StarterKit,
            Underline,
            VideoExtension,
            IframeExtension,
            TextAlign.configure({
                types: ["heading", "paragraph"],
            }),
            Highlight.configure({
                multicolor: true,
            }),
            TextStyle,
            Color,
            Link.configure({
                openOnClick: false,
                HTMLAttributes: {
                    rel: "noopener noreferrer",
                },
            }).extend({
                addAttributes() {
                    return {
                        ...this.parent?.(),
                        title: {
                            default: null,
                        },
                    };
                },
            }),
            TiptapImage.extend({
                addAttributes() {
                    return {
                        ...this.parent?.(),
                        width: {
                            default: null,
                            renderHTML: attributes => {
                                if (!attributes.width) return {};
                                return { width: attributes.width };
                            }
                        },
                        height: {
                            default: null,
                            renderHTML: attributes => {
                                if (!attributes.height) return {};
                                return { height: attributes.height };
                            }
                        }
                    };
                }
            }),
        ],
        content: formData.content,
        editorProps: {
            attributes: {
                class: 'min-h-[420px] w-full border-none focus-visible:ring-0 rounded-none p-5 text-sm text-slate-800 font-sans leading-relaxed outline-none prose max-w-none',
            },
            handlePaste(view, event) {
                if (event.clipboardData?.files && event.clipboardData.files.length > 0) {
                    const file = event.clipboardData.files[0];
                    if (file.type.startsWith('image/')) {
                        uploadFileToS3(file, "blogs/editor")
                            .then(url => {
                                const node = view.state.schema.nodes.image?.create({ src: url });
                                if (node) {
                                    const transaction = view.state.tr.replaceSelectionWith(node);
                                    view.dispatch(transaction);
                                }
                            })
                            .catch(err => {
                                console.error("Paste upload failed:", err);
                            });
                        return true;
                    }
                }

                const text = event.clipboardData?.getData('text/plain')?.trim();
                if (text) {
                    const isImageUrl = (
                        (text.startsWith('http://') || text.startsWith('https://')) &&
                        /\.(jpeg|jpg|gif|png|webp|svg)/i.test(text)
                    );

                    if (isImageUrl && view.state.schema.nodes.image) {
                        const node = view.state.schema.nodes.image.create({ src: text });
                        const transaction = view.state.tr.replaceSelectionWith(node);
                        view.dispatch(transaction);
                        return true;
                    }
                }
                return false;
            }
        },
        onUpdate: ({ editor }) => {
            setFormData(prev => ({ ...prev, content: editor.getHTML() }));
        },
    });

    // Update editor content when formData.content is populated externally (e.g. edit mode initialization)
    useEffect(() => {
        if (editor && formData.content !== undefined) {
            const currentContent = editor.getHTML();
            if (formData.content !== currentContent && !editor.isFocused) {
                editor.commands.setContent(formData.content);
            }
        }
    }, [editor, formData.content]);

    const handleOpenLinkModal = () => {
        if (!editor) return;
        const currentLinkAttrs = editor.getAttributes('link');
        const { from, to } = editor.state.selection;
        const selectedText = editor.state.doc.textBetween(from, to, ' ');

        setLinkData({
            url: currentLinkAttrs.href || "",
            text: selectedText || currentLinkAttrs.text || "",
            title: currentLinkAttrs.title || "",
            target: currentLinkAttrs.target === '_blank' ? '_blank' : '_self'
        });
        setLinkModalOpen(true);
    };

    const handleSaveLink = () => {
        if (!editor) return;
        
        if (!linkData.url) {
            editor.chain().focus().extendMarkRange('link').unsetLink().run();
            setLinkModalOpen(false);
            return;
        }

        // Normalize URL if it lacks a protocol prefix (e.g. www.google.com or google.com or amazon)
        let normalizedUrl = linkData.url.trim();
        if (normalizedUrl && !/^([a-z0-9+.-]+):/i.test(normalizedUrl) && !normalizedUrl.startsWith('/') && !normalizedUrl.startsWith('#')) {
            if (!normalizedUrl.includes('.')) {
                normalizedUrl = normalizedUrl + '.com';
            }
            normalizedUrl = 'https://' + normalizedUrl;
        }

        const targetAttr = linkData.target === '_blank' ? '_blank' : undefined;
        const { from, to } = editor.state.selection;
        const hasSelection = from !== to;

        if (hasSelection) {
            editor.chain().focus().extendMarkRange('link').setLink({
                href: normalizedUrl,
                target: targetAttr,
                title: linkData.title || undefined
            }).run();
        } else {
            const textToInsert = linkData.text || linkData.url;
            editor.chain().focus().insertContent(`<a href="${normalizedUrl}" target="${linkData.target}" title="${linkData.title || ''}">${textToInsert}</a>`).run();
        }
        setLinkModalOpen(false);
    };

    // When src changes, load image to detect original dimensions
    useEffect(() => {
        if (!imageData.src) return;
        const img = new Image();
        img.onload = () => {
            setImageData(prev => ({
                ...prev,
                width: prev.width || img.width.toString(),
                height: prev.height || img.height.toString()
            }));
        };
        img.src = imageData.src;
    }, [imageData.src]);

    const handleWidthChange = (val: string) => {
        setImageData(prev => {
            const widthNum = parseFloat(val);
            if (prev.lockAspectRatio && !isNaN(widthNum) && prev.width && prev.height) {
                const w = parseFloat(prev.width);
                const h = parseFloat(prev.height);
                if (w > 0) {
                    const ratio = h / w;
                    return {
                        ...prev,
                        width: val,
                        height: Math.round(widthNum * ratio).toString()
                    };
                }
            }
            return { ...prev, width: val };
        });
    };

    const handleHeightChange = (val: string) => {
        setImageData(prev => {
            const heightNum = parseFloat(val);
            if (prev.lockAspectRatio && !isNaN(heightNum) && prev.width && prev.height) {
                const w = parseFloat(prev.width);
                const h = parseFloat(prev.height);
                if (h > 0) {
                    const ratio = w / h;
                    return {
                        ...prev,
                        height: val,
                        width: Math.round(heightNum * ratio).toString()
                    };
                }
            }
            return { ...prev, height: val };
        });
    };

    const handleInsertImagePrompt = () => {
        if (!editor) return;
        const currentImageAttrs = editor.getAttributes('image');
        setImageData({
            src: currentImageAttrs.src || "",
            alt: currentImageAttrs.alt || "",
            width: currentImageAttrs.width || "",
            height: currentImageAttrs.height || "",
            lockAspectRatio: true
        });
        setImageModalOpen(true);
    };

    const handleSaveImage = () => {
        if (!editor) return;
        if (!imageData.src) {
            setImageModalOpen(false);
            return;
        }

        if (editor.isActive('image')) {
            editor.chain().focus().updateAttributes('image', {
                src: imageData.src,
                alt: imageData.alt || undefined,
                width: imageData.width || undefined,
                height: imageData.height || undefined
            }).run();
        } else {
            editor.chain().focus().setImage({
                src: imageData.src,
                alt: imageData.alt || undefined,
                title: imageData.alt || undefined,
            }).run();
            if (imageData.width || imageData.height) {
                editor.chain().focus().updateAttributes('image', {
                    width: imageData.width || undefined,
                    height: imageData.height || undefined
                }).run();
            }
        }
        setImageModalOpen(false);
    };

    const handleInsertVideoPrompt = () => {
        setVideoData({
            src: "",
            type: "url"
        });
        setVideoUploadError(null);
        setVideoModalOpen(true);
    };

    const handleSaveVideo = () => {
        if (!editor) return;
        if (!videoData.src) {
            setVideoModalOpen(false);
            return;
        }

        let embedHtml = "";
        let src = videoData.src.trim();

        const youtubeRegex = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
        const youtubeMatch = src.match(youtubeRegex);
        const isYoutube = youtubeMatch && youtubeMatch[2].length === 11;

        const vimeoRegex = /vimeo\.com\/(?:video\/)?([0-9]+)/;
        const vimeoMatch = src.match(vimeoRegex);
        const isVimeo = vimeoMatch;

        if (isYoutube) {
            const videoId = youtubeMatch[2];
            embedHtml = `<div class="aspect-video w-full my-6 overflow-hidden rounded-2xl border border-slate-200 shadow-sm"><iframe src="https://www.youtube.com/embed/${videoId}" class="w-full h-full" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`;
        } else if (isVimeo) {
            const videoId = vimeoMatch[1];
            embedHtml = `<div class="aspect-video w-full my-6 overflow-hidden rounded-2xl border border-slate-200 shadow-sm"><iframe src="https://player.vimeo.com/video/${videoId}" class="w-full h-full" frameborder="0" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe></div>`;
        } else {
            embedHtml = `<video src="${src}" controls class="w-full rounded-2xl border border-slate-200 my-6 max-h-[500px] shadow-sm" style="background: black;"></video>`;
        }

        editor.chain().focus().insertContent(embedHtml).run();
        setVideoModalOpen(false);
    };

    const handleOpenSourceModal = () => {
        if (!editor) return;
        setSourceHtml(editor.getHTML());
        setSourceModalOpen(true);
    };

    const handleSaveSource = () => {
        if (!editor) return;
        editor.commands.setContent(sourceHtml);
        setSourceModalOpen(false);
    };

    const handleOpenWordCountModal = () => {
        setWordCountModalOpen(true);
    };

    const getWordCountStats = () => {
        if (!editor) return { words: 0, characters: 0, paragraphs: 0 };
        const text = editor.getText();
        const html = editor.getHTML();
        const words = text.trim() ? text.trim().split(/\s+/).length : 0;
        const characters = text.length;
        const paragraphs = (html.match(/<p>/g) || []).length || 1;
        return { words, characters, paragraphs };
    };

    const handleIndent = () => {
        if (editor?.isActive('bulletList') || editor?.isActive('orderedList')) {
            editor.chain().focus().sinkListItem('listItem').run();
        }
    };

    const handleOutdent = () => {
        if (editor?.isActive('bulletList') || editor?.isActive('orderedList')) {
            editor.chain().focus().liftListItem('listItem').run();
        }
    };

    // Debounce search query
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchQuery);
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    useEffect(() => {
        fetchContentList('posts', page, 10, debouncedSearch);
        if (adminCategories.length === 0) {
            fetchCategories();
        }
    }, [fetchContentList, fetchCategories, adminCategories.length, page, debouncedSearch]);

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchQuery(e.target.value);
    };

    const handlePageChange = (newPage: number) => {
        if (newPage < 1) return;
        setPage(newPage);
    };

    const formatDateTimeForMySQL = (dateStr: string | null | undefined): string => {
        if (!dateStr) return "";
        
        const trimmed = dateStr.trim();

        // 1. If already YYYY-MM-DD HH:MM:SS, return directly
        const mysqlDateRegex = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;
        if (mysqlDateRegex.test(trimmed)) {
            return trimmed;
        }

        // 2. If YYYY-MM-DD HH:MM, append seconds
        const mysqlDateRegexNoSeconds = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/;
        if (mysqlDateRegexNoSeconds.test(trimmed)) {
            return `${trimmed}:00`;
        }

        // 3. If YYYY-MM-DD, append time
        const mysqlDateOnlyRegex = /^\d{4}-\d{2}-\d{2}$/;
        if (mysqlDateOnlyRegex.test(trimmed)) {
            return `${trimmed} 00:00:00`;
        }

        // 4. If ISO string with T, slice and replace to keep exact numbers
        if (trimmed.includes('T')) {
            const formatted = trimmed.replace('T', ' ').slice(0, 19);
            if (mysqlDateRegex.test(formatted)) {
                return formatted;
            }
        }

        // Fallback for custom text formats (uses local date getters to prevent timezone shifts)
        try {
            const date = new Date(trimmed);
            if (isNaN(date.getTime())) return trimmed;
            
            const pad = (n: number) => n.toString().padStart(2, '0');
            const yyyy = date.getFullYear();
            const mm = pad(date.getMonth() + 1);
            const dd = pad(date.getDate());
            const hh = pad(date.getHours());
            const min = pad(date.getMinutes());
            const ss = pad(date.getSeconds());
            return `${yyyy}-${mm}-${dd} ${hh}:${min}:${ss}`;
        } catch (e) {
            return trimmed;
        }
    };

    const handleOpenCreate = () => {
        const defaultDate = new Date().toISOString().slice(0, 19).replace('T', ' ');
        const initialHtml = "<p>Write your blog content here...</p>";
        setFormData({ 
            title: "", 
            slug: "", 
            content: initialHtml, 
            featureImage: "", 
            categoryId: adminCategories?.[0]?.id || "",
            keywords: "",
            publishedAt: defaultDate
        });
        editor?.commands.setContent(initialHtml);
        setViewState('create');
        setIsFormOpen(true);
    };

    const handleOpenEdit = (post: any) => {
        setSelectedPost(post);
        const postContent = post.content || "";
        setFormData({
            title: post.title || "",
            slug: post.slug || "",
            content: postContent,
            featureImage: post.featureImage || "",
            categoryId: post.categoryId || "",
            keywords: post.keywords || "",
            publishedAt: formatDateTimeForMySQL(post.publishedAt)
        });
        editor?.commands.setContent(postContent);
        setViewState('edit');
        setIsFormOpen(true);
    };

    const handleOpenDelete = (post: any) => {
        setSelectedPost(post);
        setIsDeleteModalOpen(true);
    };

    const handleCloseForm = () => {
        setIsFormOpen(false);
        setViewState('list');
        setActiveMainTab('general');
    };

    const uploadBase64ImagesToS3 = async (html: string): Promise<string> => {
        const base64Regex = /src=["'](data:image\/([a-zA-Z0-9+]+);base64,([^"']+))["']/g;
        const matches = Array.from(html.matchAll(base64Regex));
        if (matches.length === 0) return html;

        let updatedHtml = html;
        for (const match of matches) {
            const fullBase64 = match[1];
            const mimeType = match[2];
            const base64Data = match[3];
            try {
                const byteCharacters = atob(base64Data);
                const byteNumbers = new Array(byteCharacters.length);
                for (let i = 0; i < byteCharacters.length; i++) {
                    byteNumbers[i] = byteCharacters.charCodeAt(i);
                }
                const byteArray = new Uint8Array(byteNumbers);
                const ext = mimeType.toLowerCase().includes('png') ? 'png' : mimeType.toLowerCase().includes('jpeg') || mimeType.toLowerCase().includes('jpg') ? 'jpg' : mimeType.toLowerCase().includes('webp') ? 'webp' : 'png';
                const file = new File([byteArray], `blog-image-${Date.now()}.${ext}`, { type: `image/${ext}` });
                const s3Url = await uploadFileToS3(file, "blogs/editor");
                updatedHtml = updatedHtml.split(fullBase64).join(s3Url);
            } catch (e) {
                console.error("Failed to auto-upload base64 image:", e);
            }
        }
        return updatedHtml;
    };

    const handleCreate = async () => {
        if (!formData.title.trim() || formData.title.trim().length < 2) {
            alert("Title must be at least 2 characters long.");
            return;
        }

        setIsSaving(true);
        try {
            let currentHtml = editor ? editor.getHTML() : formData.content;
            if (!currentHtml || currentHtml === '<p></p>' || !currentHtml.trim()) {
                alert("Content cannot be empty.");
                setIsSaving(false);
                return;
            }

            currentHtml = await uploadBase64ImagesToS3(currentHtml);

            const cleanSlug = formData.slug
                ? formData.slug
                    .toLowerCase()
                    .trim()
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/(^-|-$)/g, '')
                : undefined;

            const submissionData = {
                title: formData.title.trim(),
                slug: cleanSlug || undefined,
                content: currentHtml,
                featureImage: formData.featureImage?.trim() || undefined,
                categoryId: formData.categoryId ? String(formData.categoryId) : undefined,
                keywords: formData.keywords?.trim() || undefined,
                publishedAt: formatDateTimeForMySQL(formData.publishedAt) || undefined
            };

            const res = await createContentItem('posts', submissionData as any);
            setIsSaving(false);
            if (res.success) {
                handleCloseForm();
                fetchContentList('posts', 1, 10);
                triggerRevalidation(
                    ['/', '/blogs', `/blog/${submissionData.slug || ''}`, `/blogs/${submissionData.slug || ''}`],
                    ['blogs', 'posts', 'resource-detail']
                );
            } else {
                alert(res.message);
            }
        } catch (err: any) {
            setIsSaving(false);
            alert(err.message || "An error occurred while creating the post.");
        }
    };

    const handleEdit = async () => {
        if (!selectedPost) return;
        if (!formData.title.trim() || formData.title.trim().length < 2) {
            alert("Title must be at least 2 characters long.");
            return;
        }

        setIsSaving(true);
        try {
            let currentHtml = editor ? editor.getHTML() : formData.content;
            if (!currentHtml || currentHtml === '<p></p>' || !currentHtml.trim()) {
                alert("Content cannot be empty.");
                setIsSaving(false);
                return;
            }

            currentHtml = await uploadBase64ImagesToS3(currentHtml);

            const cleanSlug = formData.slug
                ? formData.slug
                    .toLowerCase()
                    .trim()
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/(^-|-$)/g, '')
                : undefined;

            const submissionData = {
                title: formData.title.trim(),
                slug: cleanSlug || undefined,
                content: currentHtml,
                featureImage: formData.featureImage?.trim() || undefined,
                categoryId: formData.categoryId ? String(formData.categoryId) : undefined,
                keywords: formData.keywords?.trim() || undefined,
                publishedAt: formatDateTimeForMySQL(formData.publishedAt) || undefined
            };

            const res = await updateContentItem('posts', selectedPost.id, submissionData);
            setIsSaving(false);
            if (res.success) {
                handleCloseForm();
                fetchContentList('posts', 1, 10);
                triggerRevalidation(
                    ['/', '/blogs', `/blog/${submissionData.slug || ''}`, `/blogs/${submissionData.slug || ''}`, `/blog/${selectedPost.slug || ''}`],
                    ['blogs', 'posts', 'resource-detail']
                );
            } else {
                alert(res.message);
            }
        } catch (err: any) {
            setIsSaving(false);
            alert(err.message || "An error occurred while saving the post.");
        }
    };

    const handleDelete = async () => {
        if (!selectedPost) return;
        setIsSaving(true);
        const res = await deleteContentItem('posts', selectedPost.id);
        setIsSaving(false);
        if (res.success) {
            setIsDeleteModalOpen(false);
            fetchContentList('posts', 1, 10);
            triggerRevalidation(
                ['/', '/blogs', `/blog/${selectedPost.slug || ''}`, `/blogs/${selectedPost.slug || ''}`],
                ['blogs', 'posts', 'resource-detail']
            );
        } else {
            alert(res.message);
        }
    };

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        setUploadError(null);

        try {
            const url = await uploadFileToS3(file, "blogs");
            setFormData(prev => ({ ...prev, featureImage: url }));
        } catch (err: any) {
            console.error("S3 upload failed:", err);
            setUploadError(err.message || "Failed to upload image. Please try again.");
        } finally {
            setIsUploading(false);
        }
    };

    // Helper to auto-generate slug from title
    const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const title = e.target.value;
        const slug = title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '');
        setFormData(prev => ({ ...prev, title, slug }));
    };

    const menus = [
        { 
            label: 'File', 
            id: 'file' as const,
            items: [
                { label: 'New document', action: () => { editor?.commands.clearContent(); } },
                { label: 'Print', action: () => { window.print(); } }
            ]
        },
        { 
            label: 'Edit', 
            id: 'edit' as const,
            items: [
                { label: 'Undo', action: () => { editor?.chain().focus().undo().run(); }, disabled: () => !editor?.can().undo() },
                { label: 'Redo', action: () => { editor?.chain().focus().redo().run(); }, disabled: () => !editor?.can().redo() },
                { label: 'Select all', action: () => { editor?.chain().focus().selectAll().run(); } }
            ]
        },
        { 
            label: 'View', 
            id: 'view' as const,
            items: [
                { label: 'Show/Hide Menu', action: () => {} }
            ]
        },
        { 
            label: 'Insert', 
            id: 'insert' as const,
            items: [
                { label: 'Link...', action: () => handleOpenLinkModal() },
                { label: 'Image...', action: () => handleInsertImagePrompt() },
                { label: 'Horizontal line', action: () => { editor?.chain().focus().setHorizontalRule().run(); } }
            ]
        },
        { 
            label: 'Format', 
            id: 'formatMenu' as const,
            items: [
                { label: 'Bold', action: () => { editor?.chain().focus().toggleBold().run(); } },
                { label: 'Italic', action: () => { editor?.chain().focus().toggleItalic().run(); } },
                { label: 'Underline', action: () => { editor?.chain().focus().toggleUnderline().run(); } },
                { label: 'Strikethrough', action: () => { editor?.chain().focus().toggleStrike().run(); } },
                { label: 'Clear formatting', action: () => { editor?.chain().focus().clearNodes().unsetAllMarks().run(); } }
            ]
        },
        { 
            label: 'Tools', 
            id: 'tools' as const,
            items: [
                { label: 'Source code', action: () => handleOpenSourceModal() },
                { label: 'Word count', action: () => handleOpenWordCountModal() }
            ]
        },
        { 
            label: 'Table', 
            id: 'table' as const,
            items: [
                { label: 'Insert table', action: () => {
                    editor?.chain().focus().insertContent('<table><tr><td>Row 1, Col 1</td><td>Row 1, Col 2</td></tr></table>').run();
                } }
            ]
        },
        { 
            label: 'Help', 
            id: 'help' as const,
            items: [
                { label: 'Shortcuts', action: () => setHelpModalOpen(true) }
            ]
        }
    ];

    // Render List View
    return (
        <div className="space-y-8">
            <style dangerouslySetInnerHTML={{ __html: `
                .ProseMirror a {
                    color: #2563eb !important;
                    text-decoration: underline !important;
                    cursor: pointer !important;
                }
                .ProseMirror a:hover {
                    color: #1d4ed8 !important;
                }
                .ProseMirror img {
                    max-width: 100% !important;
                    border-radius: 0.375rem !important;
                    margin: 1.5rem auto !important;
                    display: block !important;
                }
            ` }} />
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Posts (Blogs)</h1>
                    <p className="text-slate-500">Manage and publish blog posts.</p>
                </div>
                <Button onClick={handleOpenCreate} className="bg-indigo-600 hover:bg-indigo-700 gap-2">
                    <Plus className="h-4 w-4" />
                    New Post
                </Button>
            </div>

            {/* Live Filter Controls */}
            <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg w-full sm:max-w-md focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500 focus-within:bg-white transition-all">
                    <Search className="h-4 w-4 text-slate-400 shrink-0" />
                    <input 
                        type="text" 
                        placeholder="Search by title or URL slug..." 
                        value={searchQuery}
                        onChange={handleSearchChange}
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
                        <CardTitle>All Posts</CardTitle>
                        <CardDescription>A list of all published and draft posts.</CardDescription>
                    </div>
                </CardHeader>

                <CardContent>
                    {isLoading && !isSaving ? (
                        <div className="flex justify-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                        </div>
                    ) : (
                        <>
                            <div className="overflow-x-auto w-full">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Title</TableHead>
                                        <TableHead>Published Date</TableHead>
                                        <TableHead>Slug</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {adminContent.map((q) => (
                                        <TableRow key={q.id}>
                                            <TableCell className="font-bold text-slate-900 max-w-[320px]">
                                                <div className="flex items-center gap-3">
                                                    <div className="bg-slate-100 p-2 rounded-lg flex-shrink-0">
                                                        <FileText className="h-4 w-4 text-slate-600" />
                                                    </div>
                                                    <span className="truncate" title={q.title}>{q.title}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="whitespace-nowrap">
                                                <div className="flex items-center gap-2 text-slate-500 text-sm">
                                                    <Calendar className="h-3 w-3 flex-shrink-0" />
                                                    {q.publishedAt ? new Date(q.publishedAt).toLocaleDateString() : 'Draft'}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-xs text-slate-400 font-mono max-w-[200px] truncate" title={q.slug}>{q.slug}</TableCell>
                                            <TableCell className="text-right flex items-center justify-end gap-2">
                                                <Button onClick={() => handleOpenEdit(q)} variant="ghost" size="sm" className="text-indigo-600 flex-shrink-0">
                                                    <Edit className="h-4 w-4" />
                                                </Button>
                                                <Button onClick={() => handleOpenDelete(q)} variant="ghost" size="sm" className="text-red-600 hover:text-red-700 hover:bg-red-50 flex-shrink-0">
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    {adminContent.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={4} className="text-center py-12 text-slate-500">
                                                {debouncedSearch ? `No posts matching "${debouncedSearch}".` : 'No posts found.'}
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                            </div>

                            {/* Pagination Controls */}
                            {(() => {
                                const currentPageNum = contentPagination?.page || page;
                                const totalPagesNum = contentPagination?.totalPages || 1;
                                return (
                                    <div className="flex items-center justify-between p-6 border-t border-slate-100 bg-white">
                                        <p className="text-xs text-slate-500">
                                            Showing page <span className="font-bold text-slate-900">{currentPageNum}</span> of <span className="font-bold text-slate-900">{totalPagesNum}</span>
                                            {contentPagination?.total ? ` (${contentPagination.total} total posts)` : ''}
                                        </p>
                                        <div className="flex gap-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handlePageChange(currentPageNum - 1)}
                                                disabled={currentPageNum <= 1}
                                                className="gap-1 h-8 text-xs font-semibold cursor-pointer"
                                            >
                                                <ChevronLeft className="h-3.5 w-3.5" />
                                                Previous
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handlePageChange(currentPageNum + 1)}
                                                disabled={currentPageNum >= totalPagesNum}
                                                className="gap-1 h-8 text-xs font-semibold cursor-pointer"
                                            >
                                                Next
                                                <ChevronRight className="h-3.5 w-3.5" />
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
                            <span>{viewState === 'create' ? 'Create Post' : 'Edit Post'}</span>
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
                    </DialogHeader>

                    {activeMainTab === "general" ? (
                        <>

                    <div className="flex-1 overflow-auto py-4 space-y-6">
                        <div className="grid gap-5">
                            <div className="grid gap-2">
                                <Label htmlFor="title" className="text-xs font-semibold uppercase tracking-wider text-slate-500">Title</Label>
                                <Input 
                                    id="title" 
                                    className="h-10 border-slate-200 focus-visible:ring-indigo-500 rounded-lg text-sm" 
                                    value={formData.title} 
                                    onChange={handleTitleChange} 
                                    placeholder="Finance and supply chain meet ServiceNow workflows" 
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="slug" className="text-xs font-semibold uppercase tracking-wider text-slate-500">Slug</Label>
                                <Input 
                                    id="slug" 
                                    className="h-10 border-slate-200 focus-visible:ring-indigo-500 rounded-lg text-sm" 
                                    value={formData.slug} 
                                    onChange={(e) => setFormData({...formData, slug: e.target.value})} 
                                    placeholder="finance-and-supply-chain-meet-servicenow-workflows" 
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Feature Image</Label>
                                <input 
                                    id="feature-image-file"
                                    type="file"
                                    accept="image/*"
                                    onChange={handleImageUpload}
                                    style={{ display: 'none' }}
                                    disabled={isUploading}
                                />
                                <div 
                                    onClick={() => !isUploading && document.getElementById('feature-image-file')?.click()}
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

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div className="grid gap-2">
                                    <Label htmlFor="categoryId" className="text-xs font-semibold uppercase tracking-wider text-slate-500">Category</Label>
                                    <select 
                                        id="categoryId" 
                                        value={formData.categoryId} 
                                        onChange={(e) => setFormData({...formData, categoryId: e.target.value})}
                                        className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm outline-none focus:border-indigo-500 text-slate-700"
                                    >
                                        <option value="">Select Category</option>
                                        {adminCategories.map(cat => (
                                            <option key={cat.id} value={cat.id}>{cat.title}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="publishedAt" className="text-xs font-semibold uppercase tracking-wider text-slate-500">Published At</Label>
                                    <Input 
                                        id="publishedAt" 
                                        className="h-10 border-slate-200 focus-visible:ring-indigo-500 rounded-lg text-sm font-mono" 
                                        value={formData.publishedAt} 
                                        onChange={(e) => setFormData({...formData, publishedAt: e.target.value})} 
                                        placeholder="2026-05-11 10:00:00" 
                                    />
                                </div>
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="keywords" className="text-xs font-semibold uppercase tracking-wider text-slate-500">Keywords</Label>
                                <Input 
                                    id="keywords" 
                                    className="h-10 border-slate-200 focus-visible:ring-indigo-500 rounded-lg text-sm" 
                                    value={formData.keywords} 
                                    onChange={(e) => setFormData({...formData, keywords: e.target.value})} 
                                    placeholder="Keywords" 
                                />
                            </div>

                            {/* Custom Embedded Rich Text Editor using Tiptap */}
                            <div className="grid gap-2 pt-2">
                                <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Content</Label>
                                
                                <div className="border border-slate-300 rounded-lg overflow-hidden bg-white shadow-sm flex flex-col">
                                    {/* Menu Bar */}
                                    <div className="flex items-center gap-4 px-3 py-1.5 border-b border-slate-200 bg-slate-50 text-[13px] text-slate-600 select-none overflow-x-auto relative z-30">
                                        {menus.map((menu) => (
                                            <div key={menu.id} className="relative">
                                                <button
                                                    type="button"
                                                    className={`hover:text-slate-900 hover:bg-slate-200/60 px-2 py-0.5 rounded cursor-pointer transition-colors ${activeDropdown === menu.id ? 'bg-slate-200/80 text-slate-950' : ''}`}
                                                    onClick={() => setActiveDropdown(activeDropdown === menu.id ? null : menu.id)}
                                                >
                                                    {menu.label}
                                                </button>
                                                {activeDropdown === menu.id && (
                                                    <>
                                                        <div className="fixed inset-0 z-40" onClick={() => setActiveDropdown(null)} />
                                                        <div className="absolute left-0 mt-1.5 w-44 rounded bg-white py-1 shadow-lg ring-1 ring-black/5 z-50 border border-slate-200">
                                                            {menu.items.map((item, index) => {
                                                                const isDisabled = (item as any).disabled ? (item as any).disabled() : false;
                                                                return (
                                                                    <button
                                                                        key={index}
                                                                        type="button"
                                                                        disabled={isDisabled}
                                                                        className={`w-full text-left px-4 py-1.5 text-xs text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent flex justify-between items-center`}
                                                                        onClick={() => {
                                                                            item.action();
                                                                            setActiveDropdown(null);
                                                                        }}
                                                                    >
                                                                        {item.label}
                                                                    </button>
                                                                );
                                                            })}
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        ))}
                                    </div>

                                    {/* Actions Toolbar Row */}
                                    <div className="flex flex-wrap items-center gap-1 px-2 py-1.5 border-b border-slate-200 bg-white relative z-20">
                                        <Button 
                                            type="button" 
                                            variant="ghost" 
                                            size="icon" 
                                            className="h-7 w-7 rounded text-slate-600 hover:bg-slate-100 disabled:opacity-50" 
                                            onClick={() => editor?.chain().focus().undo().run()} 
                                            disabled={!editor?.can().undo()}
                                            title="Undo (Ctrl+Z)"
                                        >
                                            <Undo className="h-3.5 w-3.5" />
                                        </Button>
                                        <Button 
                                            type="button" 
                                            variant="ghost" 
                                            size="icon" 
                                            className="h-7 w-7 rounded text-slate-600 hover:bg-slate-100 disabled:opacity-50" 
                                            onClick={() => editor?.chain().focus().redo().run()} 
                                            disabled={!editor?.can().redo()}
                                            title="Redo (Ctrl+Y)"
                                        >
                                            <Redo className="h-3.5 w-3.5" />
                                        </Button>
                                        
                                        <div className="h-4 w-[1px] bg-slate-200 mx-1" />
                                        
                                        {/* Format Dropdown */}
                                        <div className="relative">
                                            <button
                                                type="button"
                                                className="flex items-center gap-1 h-7 text-xs bg-transparent hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-all font-medium text-slate-700 cursor-pointer px-2 rounded"
                                                onClick={() => setActiveDropdown(activeDropdown === 'format' ? null : 'format')}
                                            >
                                                <span>
                                                    {editor?.isActive('heading', { level: 1 }) ? 'Heading 1' :
                                                     editor?.isActive('heading', { level: 2 }) ? 'Heading 2' :
                                                     editor?.isActive('heading', { level: 3 }) ? 'Heading 3' :
                                                     editor?.isActive('heading', { level: 4 }) ? 'Heading 4' :
                                                     editor?.isActive('heading', { level: 5 }) ? 'Heading 5' :
                                                     editor?.isActive('heading', { level: 6 }) ? 'Heading 6' :
                                                     editor?.isActive('codeBlock') ? 'Preformatted' : 'Paragraph'}
                                                </span>
                                                <ChevronDown className="h-3 w-3 text-slate-500" />
                                            </button>

                                            {activeDropdown === 'format' && (
                                                <>
                                                    <div className="fixed inset-0 z-40" onClick={() => setActiveDropdown(null)} />
                                                    <div className="absolute left-0 mt-1 w-36 rounded bg-white py-1 shadow-lg ring-1 ring-black/5 z-50 border border-slate-200">
                                                        {[
                                                            { label: 'Paragraph', action: () => editor?.chain().focus().setParagraph().run() },
                                                            { label: 'Heading 1', action: () => editor?.chain().focus().toggleHeading({ level: 1 }).run() },
                                                            { label: 'Heading 2', action: () => editor?.chain().focus().toggleHeading({ level: 2 }).run() },
                                                            { label: 'Heading 3', action: () => editor?.chain().focus().toggleHeading({ level: 3 }).run() },
                                                            { label: 'Heading 4', action: () => editor?.chain().focus().toggleHeading({ level: 4 }).run() },
                                                            { label: 'Heading 5', action: () => editor?.chain().focus().toggleHeading({ level: 5 }).run() },
                                                            { label: 'Heading 6', action: () => editor?.chain().focus().toggleHeading({ level: 6 }).run() },
                                                            { label: 'Preformatted', action: () => editor?.chain().focus().toggleCodeBlock().run() }
                                                        ].map((item, index) => (
                                                            <button
                                                                key={index}
                                                                type="button"
                                                                className="w-full text-left px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100"
                                                                onClick={() => {
                                                                    item.action();
                                                                    setActiveDropdown(null);
                                                                }}
                                                            >
                                                                {item.label}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </>
                                            )}
                                        </div>

                                        <div className="h-4 w-[1px] bg-slate-200 mx-1" />

                                        <Button 
                                            type="button" 
                                            variant="ghost" 
                                            size="icon" 
                                            className={`h-7 w-7 rounded font-bold ${editor?.isActive('bold') ? 'bg-slate-100 text-slate-900' : 'text-slate-700 hover:bg-slate-100'}`} 
                                            onClick={() => editor?.chain().focus().toggleBold().run()} 
                                            title="Bold (Ctrl+B)"
                                        >
                                            <Bold className="h-3.5 w-3.5" />
                                        </Button>
                                        <Button 
                                            type="button" 
                                            variant="ghost" 
                                            size="icon" 
                                            className={`h-7 w-7 rounded italic ${editor?.isActive('italic') ? 'bg-slate-100 text-slate-900' : 'text-slate-700 hover:bg-slate-100'}`} 
                                            onClick={() => editor?.chain().focus().toggleItalic().run()} 
                                            title="Italic (Ctrl+I)"
                                        >
                                            <Italic className="h-3.5 w-3.5" />
                                        </Button>
                                        <Button 
                                            type="button" 
                                            variant="ghost" 
                                            size="icon" 
                                            className={`h-7 w-7 rounded ${editor?.isActive('underline') ? 'bg-slate-100 text-slate-900' : 'text-slate-700 hover:bg-slate-100'}`} 
                                            onClick={() => editor?.chain().focus().toggleUnderline().run()} 
                                            title="Underline (Ctrl+U)"
                                        >
                                            <LucideUnderline className="h-3.5 w-3.5" />
                                        </Button>
                                        <Button 
                                            type="button" 
                                            variant="ghost" 
                                            size="icon" 
                                            className={`h-7 w-7 rounded line-through ${editor?.isActive('strike') ? 'bg-slate-100 text-slate-900' : 'text-slate-700 hover:bg-slate-100'}`} 
                                            onClick={() => editor?.chain().focus().toggleStrike().run()} 
                                            title="Strikethrough (Ctrl+Shift+X)"
                                        >
                                            <Strikethrough className="h-3.5 w-3.5" />
                                        </Button>

                                        <div className="h-4 w-[1px] bg-slate-200 mx-1" />

                                        {/* Text Color Picker */}
                                        <div className="relative">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className={`h-7 w-7 rounded ${activeDropdown === 'color' ? 'bg-slate-100' : 'text-slate-700 hover:bg-slate-100'}`}
                                                onClick={() => setActiveDropdown(activeDropdown === 'color' ? null : 'color')}
                                                title="Text Color"
                                            >
                                                <div className="flex flex-col items-center justify-center relative">
                                                    <Type className="h-3.5 w-3.5" />
                                                    <div className="absolute bottom-[-2px] h-[3px] w-4 rounded-sm bg-slate-900" style={{ backgroundColor: editor?.getAttributes('textStyle').color || '#000000' }} />
                                                </div>
                                            </Button>
                                            {activeDropdown === 'color' && (
                                                <>
                                                    <div className="fixed inset-0 z-40" onClick={() => setActiveDropdown(null)} />
                                                    <div className="absolute left-0 mt-1 p-2 rounded bg-white shadow-lg ring-1 ring-black/5 z-50 border border-slate-200 w-44">
                                                        <div className="grid grid-cols-5 gap-1.5 pb-2">
                                                            {textColors.map((color) => (
                                                                <button
                                                                    key={color.value}
                                                                    type="button"
                                                                    className="w-5 h-5 rounded border border-slate-200 hover:scale-110 transition-transform cursor-pointer shadow-sm"
                                                                    style={{ backgroundColor: color.value }}
                                                                    title={color.name}
                                                                    onClick={() => {
                                                                        editor?.chain().focus().setColor(color.value).run();
                                                                        setActiveDropdown(null);
                                                                    }}
                                                                />
                                                            ))}
                                                        </div>
                                                        <div className="border-t border-slate-100 pt-1.5 flex justify-center">
                                                            <button
                                                                type="button"
                                                                className="text-[10px] text-slate-500 hover:text-slate-950 font-semibold uppercase tracking-wider cursor-pointer"
                                                                onClick={() => {
                                                                    editor?.chain().focus().unsetColor().run();
                                                                    setActiveDropdown(null);
                                                                }}
                                                            >
                                                                Reset Color
                                                            </button>
                                                        </div>
                                                    </div>
                                                </>
                                            )}
                                        </div>

                                        {/* Highlight Color Picker */}
                                        <div className="relative">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className={`h-7 w-7 rounded ${activeDropdown === 'highlight' ? 'bg-slate-100' : 'text-slate-700 hover:bg-slate-100'}`}
                                                onClick={() => setActiveDropdown(activeDropdown === 'highlight' ? null : 'highlight')}
                                                title="Highlight Color"
                                            >
                                                <div className="flex flex-col items-center justify-center relative">
                                                    <PaintBucket className="h-3.5 w-3.5" />
                                                    <div className="absolute bottom-[-2px] h-[3px] w-4 rounded-sm bg-yellow-400" />
                                                </div>
                                            </Button>
                                            {activeDropdown === 'highlight' && (
                                                <>
                                                    <div className="fixed inset-0 z-40" onClick={() => setActiveDropdown(null)} />
                                                    <div className="absolute left-0 mt-1 p-2 rounded bg-white shadow-lg ring-1 ring-black/5 z-50 border border-slate-200 w-44">
                                                        <div className="grid grid-cols-5 gap-1.5 pb-2">
                                                            {highlightColors.map((color) => (
                                                                <button
                                                                    key={color.value}
                                                                    type="button"
                                                                    className="w-5 h-5 rounded border border-slate-200 hover:scale-110 transition-transform cursor-pointer shadow-sm"
                                                                    style={{ backgroundColor: color.value }}
                                                                    title={color.name}
                                                                    onClick={() => {
                                                                        editor?.chain().focus().setHighlight({ color: color.value }).run();
                                                                        setActiveDropdown(null);
                                                                    }}
                                                                />
                                                            ))}
                                                        </div>
                                                        <div className="border-t border-slate-100 pt-1.5 flex justify-center">
                                                            <button
                                                                type="button"
                                                                className="text-[10px] text-slate-500 hover:text-slate-950 font-semibold uppercase tracking-wider cursor-pointer"
                                                                onClick={() => {
                                                                    editor?.chain().focus().unsetHighlight().run();
                                                                    setActiveDropdown(null);
                                                                }}
                                                            >
                                                                Reset Highlight
                                                            </button>
                                                        </div>
                                                    </div>
                                                </>
                                            )}
                                        </div>

                                        <div className="h-4 w-[1px] bg-slate-200 mx-1" />

                                        {/* Alignments */}
                                        <Button 
                                            type="button" 
                                            variant="ghost" 
                                            size="icon" 
                                            className={`h-7 w-7 rounded ${editor?.isActive({ textAlign: 'left' }) ? 'bg-slate-100' : 'text-slate-700 hover:bg-slate-100'}`} 
                                            onClick={() => editor?.chain().focus().setTextAlign('left').run()} 
                                            title="Align Left"
                                        >
                                            <AlignLeft className="h-3.5 w-3.5" />
                                        </Button>
                                        <Button 
                                            type="button" 
                                            variant="ghost" 
                                            size="icon" 
                                            className={`h-7 w-7 rounded ${editor?.isActive({ textAlign: 'center' }) ? 'bg-slate-100' : 'text-slate-700 hover:bg-slate-100'}`} 
                                            onClick={() => editor?.chain().focus().setTextAlign('center').run()} 
                                            title="Align Center"
                                        >
                                            <AlignCenter className="h-3.5 w-3.5" />
                                        </Button>
                                        <Button 
                                            type="button" 
                                            variant="ghost" 
                                            size="icon" 
                                            className={`h-7 w-7 rounded ${editor?.isActive({ textAlign: 'right' }) ? 'bg-slate-100' : 'text-slate-700 hover:bg-slate-100'}`} 
                                            onClick={() => editor?.chain().focus().setTextAlign('right').run()} 
                                            title="Align Right"
                                        >
                                            <AlignRight className="h-3.5 w-3.5" />
                                        </Button>
                                        <Button 
                                            type="button" 
                                            variant="ghost" 
                                            size="icon" 
                                            className={`h-7 w-7 rounded ${editor?.isActive({ textAlign: 'justify' }) ? 'bg-slate-100' : 'text-slate-700 hover:bg-slate-100'}`} 
                                            onClick={() => editor?.chain().focus().setTextAlign('justify').run()} 
                                            title="Justify"
                                        >
                                            <AlignJustify className="h-3.5 w-3.5" />
                                        </Button>

                                        <div className="h-4 w-[1px] bg-slate-200 mx-1" />

                                        {/* Lists & Indents */}
                                        <Button 
                                            type="button" 
                                            variant="ghost" 
                                            size="icon" 
                                            className={`h-7 w-7 rounded ${editor?.isActive('bulletList') ? 'bg-slate-100 text-slate-900' : 'text-slate-700 hover:bg-slate-100'}`} 
                                            onClick={() => editor?.chain().focus().toggleBulletList().run()} 
                                            title="Bullet List (Ctrl+Shift+8)"
                                        >
                                            <List className="h-3.5 w-3.5" />
                                        </Button>
                                        <Button 
                                            type="button" 
                                            variant="ghost" 
                                            size="icon" 
                                            className={`h-7 w-7 rounded ${editor?.isActive('orderedList') ? 'bg-slate-100 text-slate-900' : 'text-slate-700 hover:bg-slate-100'}`} 
                                            onClick={() => editor?.chain().focus().toggleOrderedList().run()} 
                                            title="Numbered List (Ctrl+Shift+7)"
                                        >
                                            <ListOrdered className="h-3.5 w-3.5" />
                                        </Button>
                                        <Button 
                                            type="button" 
                                            variant="ghost" 
                                            size="icon" 
                                            className="h-7 w-7 rounded text-slate-700 hover:bg-slate-100 disabled:opacity-40" 
                                            onClick={handleOutdent} 
                                            disabled={!(editor?.isActive('bulletList') || editor?.isActive('orderedList'))}
                                            title="Decrease Indent"
                                        >
                                            <Outdent className="h-3.5 w-3.5" />
                                        </Button>
                                        <Button 
                                            type="button" 
                                            variant="ghost" 
                                            size="icon" 
                                            className="h-7 w-7 rounded text-slate-700 hover:bg-slate-100 disabled:opacity-40" 
                                            onClick={handleIndent} 
                                            disabled={!(editor?.isActive('bulletList') || editor?.isActive('orderedList'))}
                                            title="Increase Indent"
                                        >
                                            <Indent className="h-3.5 w-3.5" />
                                        </Button>

                                        <div className="h-4 w-[1px] bg-slate-200 mx-1" />

                                        {/* Miscellaneous Insert */}
                                        <Button 
                                            type="button" 
                                            variant="ghost" 
                                            size="icon" 
                                            className="h-7 w-7 rounded text-slate-700 hover:bg-slate-100" 
                                            onClick={handleOpenLinkModal} 
                                            title="Insert Link..."
                                        >
                                            <LinkIcon className="h-3.5 w-3.5" />
                                        </Button>
                                        <Button 
                                            type="button" 
                                            variant="ghost" 
                                            size="icon" 
                                            className="h-7 w-7 rounded text-slate-700 hover:bg-slate-100" 
                                            onClick={handleInsertImagePrompt} 
                                            title="Insert Image..."
                                        >
                                            <ImageIcon className="h-3.5 w-3.5" />
                                        </Button>
                                        <Button 
                                            type="button" 
                                            variant="ghost" 
                                            size="icon" 
                                            className="h-7 w-7 rounded text-slate-700 hover:bg-slate-100" 
                                            onClick={handleInsertVideoPrompt} 
                                            title="Insert Video..."
                                        >
                                            <Video className="h-3.5 w-3.5" />
                                        </Button>

                                        <div className="h-4 w-[1px] bg-slate-200 mx-1" />

                                        {/* Clear formatting */}
                                        <Button 
                                            type="button" 
                                            variant="ghost" 
                                            size="icon" 
                                            className="h-7 w-7 rounded text-slate-700 hover:bg-slate-100" 
                                            onClick={() => editor?.chain().focus().clearNodes().unsetAllMarks().run()} 
                                            title="Clear Formatting"
                                        >
                                            <Baseline className="h-3.5 w-3.5" />
                                        </Button>

                                        <div className="h-4 w-[1px] bg-slate-200 mx-1" />

                                        {/* Help dialog trigger */}
                                        <Button 
                                            type="button" 
                                            variant="ghost" 
                                            size="icon" 
                                            className="h-7 w-7 rounded text-slate-500 hover:bg-slate-100" 
                                            onClick={() => setHelpModalOpen(true)} 
                                            title="Help & Shortcuts"
                                        >
                                            <HelpCircle className="h-3.5 w-3.5" />
                                        </Button>
                                    </div>

                                    {/* Actual Tiptap Rich Text Editor Content Viewport */}
                                    <div className="editor-viewport overflow-y-auto max-h-[450px]">
                                        <EditorContent editor={editor} className="w-full" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex-shrink-0 pt-4 border-t border-slate-100 flex justify-end gap-3">
                        <Button 
                            type="button"
                            size="sm" 
                            onClick={handleCloseForm}
                            className="bg-rose-500 hover:bg-rose-600 text-white font-medium px-5 h-9 rounded"
                        >
                            Cancel
                        </Button>
                        <Button 
                            type="button"
                            size="sm" 
                            onClick={viewState === 'create' ? handleCreate : handleEdit} 
                            disabled={isSaving} 
                            className="bg-emerald-500 hover:bg-emerald-600 text-white font-medium px-6 h-9 rounded"
                        >
                            {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                            Save
                        </Button>
                    </div>
                        </>
                    ) : (
                        <div className="flex-1 overflow-auto py-4 pr-2 custom-scrollbar">
                            <SEOForm
                                objectType="App\\Post"
                                objectId={selectedPost?.id}
                                defaultPath={`/blog/${formData.slug}`}
                                defaultTitle={formData.title}
                                defaultDescription={formData.content}
                                onSaveSuccess={handleCloseForm}
                            />
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Delete Modal */}
            <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Post</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete <span className="font-bold text-slate-900">{selectedPost?.title}</span>? This action cannot be undone.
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

            {/* Insert/Edit Link Modal */}
            <Dialog open={linkModalOpen} onOpenChange={setLinkModalOpen}>
                <DialogContent className="max-w-[450px] p-6 rounded-lg bg-white shadow-xl border border-slate-200 z-[9999]">
                    <DialogHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-3">
                        <DialogTitle className="text-lg font-semibold text-slate-900">Insert/Edit Link</DialogTitle>
                    </DialogHeader>
                    
                    <div className="space-y-4 py-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="link-url" className="text-xs font-semibold text-slate-500 uppercase tracking-wider">URL</Label>
                            <Input 
                                id="link-url" 
                                className="h-9 border-slate-200 focus-visible:ring-indigo-500 rounded text-sm" 
                                value={linkData.url} 
                                onChange={(e) => setLinkData(prev => ({ ...prev, url: e.target.value }))} 
                                placeholder="https://example.com"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="link-text" className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Text to display</Label>
                            <Input 
                                id="link-text" 
                                className="h-9 border-slate-200 focus-visible:ring-indigo-500 rounded text-sm" 
                                value={linkData.text} 
                                onChange={(e) => setLinkData(prev => ({ ...prev, text: e.target.value }))} 
                                placeholder="Text to show"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="link-title" className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Title</Label>
                            <Input 
                                id="link-title" 
                                className="h-9 border-slate-200 focus-visible:ring-indigo-500 rounded text-sm" 
                                value={linkData.title} 
                                onChange={(e) => setLinkData(prev => ({ ...prev, title: e.target.value }))} 
                                placeholder="Link title (tooltip)"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="link-target" className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Open link in...</Label>
                            <select 
                                id="link-target"
                                className="w-full h-9 rounded border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-500 text-slate-700"
                                value={linkData.target}
                                onChange={(e) => setLinkData(prev => ({ ...prev, target: e.target.value }))}
                            >
                                <option value="_self">Current window</option>
                                <option value="_blank">New window</option>
                            </select>
                        </div>
                    </div>

                    <DialogFooter className="flex justify-end gap-2 border-t border-slate-100 pt-4 mt-2">
                        <Button 
                            type="button" 
                            variant="secondary"
                            onClick={() => setLinkModalOpen(false)}
                            className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium px-4 h-9 rounded text-sm"
                        >
                            Cancel
                        </Button>
                        <Button 
                            type="button"
                            onClick={handleSaveLink}
                            className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 h-9 rounded text-sm"
                        >
                            Save
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Source Code Modal */}
            <Dialog open={sourceModalOpen} onOpenChange={setSourceModalOpen}>
                <DialogContent className="max-w-[700px] w-11/12 rounded-lg bg-white shadow-xl border border-slate-200 z-[9999]">
                    <DialogHeader className="border-b border-slate-100 pb-3">
                        <DialogTitle className="text-lg font-semibold text-slate-900">HTML Source Code</DialogTitle>
                    </DialogHeader>
                    
                    <div className="py-4">
                        <textarea
                            value={sourceHtml}
                            onChange={(e) => setSourceHtml(e.target.value)}
                            className="w-full h-[350px] font-mono text-xs border border-slate-200 rounded p-3 focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-slate-50 text-slate-800"
                            placeholder="Enter raw HTML content here..."
                        />
                    </div>

                    <DialogFooter className="flex justify-end gap-2 border-t border-slate-100 pt-4 mt-2">
                        <Button 
                            type="button" 
                            variant="secondary"
                            onClick={() => setSourceModalOpen(false)}
                            className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium px-4 h-9 rounded text-sm"
                        >
                            Cancel
                        </Button>
                        <Button 
                            type="button"
                            onClick={handleSaveSource}
                            className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 h-9 rounded text-sm"
                        >
                            Save
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Word Count Modal */}
            <Dialog open={wordCountModalOpen} onOpenChange={setWordCountModalOpen}>
                <DialogContent className="max-w-[400px] p-6 rounded-lg bg-white shadow-xl border border-slate-200 z-[9999]">
                    <DialogHeader className="border-b border-slate-100 pb-3">
                        <DialogTitle className="text-lg font-semibold text-slate-900">Word Count</DialogTitle>
                    </DialogHeader>
                    
                    <div className="py-4 space-y-3 text-sm text-slate-600">
                        <div className="flex justify-between border-b border-slate-100 pb-2">
                            <span>Words</span>
                            <span className="font-semibold text-slate-900">{getWordCountStats().words}</span>
                        </div>
                        <div className="flex justify-between border-b border-slate-100 pb-2">
                            <span>Characters</span>
                            <span className="font-semibold text-slate-900">{getWordCountStats().characters}</span>
                        </div>
                        <div className="flex justify-between pb-1">
                            <span>Paragraphs</span>
                            <span className="font-semibold text-slate-900">{getWordCountStats().paragraphs}</span>
                        </div>
                    </div>

                    <DialogFooter className="border-t border-slate-100 pt-4 mt-2">
                        <Button 
                            type="button" 
                            onClick={() => setWordCountModalOpen(false)}
                            className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold h-9 rounded text-sm border border-slate-200"
                        >
                            Close
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Help/Shortcuts Modal */}
            <Dialog open={helpModalOpen} onOpenChange={setHelpModalOpen}>
                <DialogContent className="max-w-[450px] p-6 rounded-lg bg-white shadow-xl border border-slate-200 z-[9999]">
                    <DialogHeader className="border-b border-slate-100 pb-3">
                        <DialogTitle className="text-lg font-semibold text-slate-900">Help & Shortcuts</DialogTitle>
                    </DialogHeader>
                    
                    <div className="py-4 space-y-3 text-sm text-slate-600 max-h-[300px] overflow-y-auto">
                        <div className="grid grid-cols-2 border-b border-slate-100 pb-2">
                            <span className="font-semibold text-slate-800">Bold</span>
                            <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded text-xs justify-self-end">Ctrl + B</kbd>
                        </div>
                        <div className="grid grid-cols-2 border-b border-slate-100 pb-2">
                            <span className="font-semibold text-slate-800">Italic</span>
                            <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded text-xs justify-self-end">Ctrl + I</kbd>
                        </div>
                        <div className="grid grid-cols-2 border-b border-slate-100 pb-2">
                            <span className="font-semibold text-slate-800">Underline</span>
                            <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded text-xs justify-self-end">Ctrl + U</kbd>
                        </div>
                        <div className="grid grid-cols-2 border-b border-slate-100 pb-2">
                            <span className="font-semibold text-slate-800">Strikethrough</span>
                            <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded text-xs justify-self-end">Ctrl + Shift + X</kbd>
                        </div>
                        <div className="grid grid-cols-2 border-b border-slate-100 pb-2">
                            <span className="font-semibold text-slate-800">Heading 1-6</span>
                            <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded text-xs justify-self-end">Ctrl + Alt + [1-6]</kbd>
                        </div>
                        <div className="grid grid-cols-2 border-b border-slate-100 pb-2">
                            <span className="font-semibold text-slate-800">Bullet List</span>
                            <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded text-xs justify-self-end">Ctrl + Shift + 8</kbd>
                        </div>
                        <div className="grid grid-cols-2 border-b border-slate-100 pb-2">
                            <span className="font-semibold text-slate-800">Ordered List</span>
                            <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded text-xs justify-self-end">Ctrl + Shift + 7</kbd>
                        </div>
                        <div className="grid grid-cols-2 border-b border-slate-100 pb-2">
                            <span className="font-semibold text-slate-800">Undo</span>
                            <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded text-xs justify-self-end">Ctrl + Z</kbd>
                        </div>
                        <div className="grid grid-cols-2">
                            <span className="font-semibold text-slate-800">Redo</span>
                            <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded text-xs justify-self-end">Ctrl + Y</kbd>
                        </div>
                    </div>

                    <DialogFooter className="border-t border-slate-100 pt-4 mt-2">
                        <Button 
                            type="button" 
                            onClick={() => setHelpModalOpen(false)}
                            className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold h-9 rounded text-sm border border-slate-200"
                        >
                            Close
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Insert/Edit Image Modal */}
            <Dialog open={imageModalOpen} onOpenChange={setImageModalOpen}>
                <DialogContent className="max-w-[450px] p-6 rounded-lg bg-white shadow-xl border border-slate-200 z-[9999]">
                    <DialogHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-3">
                        <DialogTitle className="text-lg font-semibold text-slate-900">Insert/Edit Image</DialogTitle>
                    </DialogHeader>
                    
                    <div className="space-y-4 py-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="image-src" className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Source</Label>
                            <div className="flex gap-2 items-center">
                                <Input 
                                    id="image-src" 
                                    className="h-9 border-slate-200 focus-visible:ring-indigo-500 rounded text-sm flex-1" 
                                    value={imageData.src} 
                                    onChange={(e) => setImageData(prev => ({ ...prev, src: e.target.value }))} 
                                    placeholder="https://example.com/image.jpg"
                                />
                                {imageData.src && (
                                    <div className="h-9 w-9 rounded border border-slate-200 overflow-hidden bg-slate-50 flex-shrink-0 flex items-center justify-center">
                                        <img src={imageData.src} alt="Preview" className="h-full w-full object-cover" />
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Or Upload from computer</Label>
                            <Input 
                                type="file" 
                                accept="image/*"
                                onChange={handleEditorImageUpload} 
                                disabled={isEditorImageUploading}
                                className="h-9 border-slate-200 text-xs cursor-pointer file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-600 hover:file:bg-indigo-100"
                            />
                            {isEditorImageUploading && (
                                <div className="flex items-center gap-2 text-xs text-indigo-600 font-medium">
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                    <span>Uploading to S3...</span>
                                </div>
                            )}
                            {editorImageUploadError && (
                                <div className="text-xs text-red-500 font-medium">
                                    {editorImageUploadError}
                                </div>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="image-alt" className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Alternative description</Label>
                            <Input 
                                id="image-alt" 
                                className="h-9 border-slate-200 focus-visible:ring-indigo-500 rounded text-sm" 
                                value={imageData.alt} 
                                onChange={(e) => setImageData(prev => ({ ...prev, alt: e.target.value }))} 
                                placeholder="Alternative description"
                            />
                        </div>

                        <div className="flex gap-4 items-end">
                            <div className="space-y-1.5 flex-1">
                                <Label htmlFor="image-width" className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Width</Label>
                                <Input 
                                    id="image-width" 
                                    className="h-9 border-slate-200 focus-visible:ring-indigo-500 rounded text-sm font-mono" 
                                    value={imageData.width} 
                                    onChange={(e) => handleWidthChange(e.target.value)} 
                                    placeholder="Auto"
                                />
                            </div>

                            <div className="flex flex-col items-center justify-center pb-1 cursor-pointer" onClick={() => setImageData(prev => ({ ...prev, lockAspectRatio: !prev.lockAspectRatio }))}>
                                <div className={`p-1.5 rounded border ${imageData.lockAspectRatio ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-slate-50 border-slate-200 text-slate-400'}`} title={imageData.lockAspectRatio ? "Constrain proportions" : "Do not constrain proportions"}>
                                    {imageData.lockAspectRatio ? (
                                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                                    ) : (
                                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-1.5 flex-1">
                                <Label htmlFor="image-height" className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Height</Label>
                                <Input 
                                    id="image-height" 
                                    className="h-9 border-slate-200 focus-visible:ring-indigo-500 rounded text-sm font-mono" 
                                    value={imageData.height} 
                                    onChange={(e) => handleHeightChange(e.target.value)} 
                                    placeholder="Auto"
                                />
                            </div>
                        </div>
                    </div>

                    <DialogFooter className="flex justify-end gap-2 border-t border-slate-100 pt-4 mt-2">
                        <Button 
                            type="button" 
                            variant="secondary"
                            className="h-9 text-slate-600 px-4 rounded text-xs font-semibold"
                            onClick={() => setImageModalOpen(false)}
                        >
                            Cancel
                        </Button>
                        <Button 
                            type="button" 
                            className="h-9 bg-indigo-600 hover:bg-indigo-700 text-white px-5 rounded text-xs font-semibold"
                            onClick={handleSaveImage}
                        >
                            Save
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Insert/Edit Video Modal */}
            <Dialog open={videoModalOpen} onOpenChange={setVideoModalOpen}>
                <DialogContent className="max-w-[450px] p-6 rounded-lg bg-white shadow-xl border border-slate-200 z-[9999]">
                    <DialogHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-3">
                        <DialogTitle className="text-lg font-semibold text-slate-900">Insert Video</DialogTitle>
                    </DialogHeader>
                    
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Video Source Type</Label>
                            <div className="flex gap-4">
                                <label className="flex items-center gap-1.5 text-sm font-semibold text-slate-700 cursor-pointer">
                                    <input 
                                        type="radio" 
                                        name="video-type" 
                                        checked={videoData.type === 'url'} 
                                        onChange={() => setVideoData(prev => ({ ...prev, type: 'url' }))}
                                    />
                                    Embed URL
                                </label>
                                <label className="flex items-center gap-1.5 text-sm font-semibold text-slate-700 cursor-pointer">
                                    <input 
                                        type="radio" 
                                        name="video-type" 
                                        checked={videoData.type === 'upload'} 
                                        onChange={() => setVideoData(prev => ({ ...prev, type: 'upload' }))}
                                    />
                                    Upload Video File
                                </label>
                            </div>
                        </div>

                        {videoData.type === 'url' ? (
                            <div className="space-y-1.5">
                                <Label htmlFor="video-src" className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Video URL</Label>
                                <Input 
                                    id="video-src" 
                                    className="h-9 border-slate-200 focus-visible:ring-indigo-500 rounded text-sm w-full font-mono" 
                                    value={videoData.src} 
                                    onChange={(e) => setVideoData(prev => ({ ...prev, src: e.target.value }))} 
                                    placeholder="E.g., YouTube, Vimeo, or raw MP4 link"
                                />
                            </div>
                        ) : (
                            <div className="space-y-1.5">
                                <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Upload Video File (.mp4, .webm, etc.)</Label>
                                <Input 
                                    type="file" 
                                    accept="video/*"
                                    onChange={handleVideoUpload} 
                                    disabled={isVideoUploading}
                                    className="h-9 border-slate-200 text-xs cursor-pointer file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-600 hover:file:bg-indigo-100"
                                />
                                {isVideoUploading && (
                                    <div className="flex items-center gap-2 text-xs text-indigo-600 font-medium">
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                        <span>Uploading to S3...</span>
                                    </div>
                                )}
                                {videoUploadError && (
                                    <div className="text-xs text-red-500 font-medium">
                                        {videoUploadError}
                                    </div>
                                )}
                                {videoData.src && (
                                    <div className="text-xs text-emerald-600 font-semibold mt-1.5 bg-emerald-50 border border-emerald-100 rounded-lg p-2.5 break-all">
                                        Uploaded successfully: {videoData.src}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    <DialogFooter className="flex justify-end gap-2 border-t border-slate-100 pt-4 mt-2">
                        <Button 
                            type="button" 
                            variant="secondary"
                            className="h-9 text-slate-600 px-4 rounded text-xs font-semibold"
                            onClick={() => setVideoModalOpen(false)}
                        >
                            Cancel
                        </Button>
                        <Button 
                            type="button" 
                            disabled={isVideoUploading || !videoData.src}
                            className="h-9 bg-indigo-600 hover:bg-indigo-700 text-white px-5 rounded text-xs font-semibold"
                            onClick={handleSaveVideo}
                        >
                            Insert
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

