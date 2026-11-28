import { create } from 'zustand';
import {
    createCourse, CreateCourseData, CourseRequestData, AdminCourse, fetchAdminCourseById,
    updateAdminCourse, deleteAdminCourse, fetchAdminCategories, createAdminCategory, updateAdminCategory, fetchAdminCourses,
    fetchAdminInterviewQuestions, fetchAdminOffers, fetchAdminReviews,
    fetchAdminCoursesByCategory, updateSectionPositions,
    fetchAdminContentList, fetchAdminContentById, createAdminContent,
    updateAdminContent, deleteAdminContent, CreateContentData, UpdateContentData, ContentItem,
    fetchAdminUsersList, fetchAdminUserById, createAdminUser, updateAdminUser, deleteAdminUser, CreateUserData, UpdateUserData, UserItem,
    fetchAdminReviewById, createAdminReview, updateAdminReview, deleteAdminReview, CreateReviewData, UpdateReviewData, ReviewItem,
    CourseTemplateItem, fetchAdminCourseTemplates, fetchAdminCourseTemplateById, updateAdminCourseTemplate,
    createAdminCourseTemplate, deleteAdminCourseTemplate,
    SectionItem, CreateSectionData, fetchAdminSections, fetchAdminSectionById, createAdminSection, updateAdminSection, deleteAdminSection,
    createAdminCourseSection, updateAdminCourseSection, deleteAdminCourseSection, fetchAdminCourseSections,
    fetchAdminPaymentsList,
    SeoPageItem, SeoSettingItem, SeoMetaTagItem,
    fetchPublicSeo, fetchAdminSeoPages, fetchAdminSeoPageById, createAdminSeoPage, updateAdminSeoPage, deleteAdminSeoPage,
    fetchAdminSeoSettings, fetchAdminSeoSettingById, createAdminSeoSetting, updateAdminSeoSetting, deleteAdminSeoSetting,
    fetchAdminSeoMetaTags, fetchAdminSeoMetaTagById, createAdminSeoMetaTag, updateAdminSeoMetaTag, deleteAdminSeoMetaTag,
    fetchAdminCourseOffers, fetchAdminCourseOfferById, createAdminCourseOffer, updateAdminCourseOffer, deleteAdminCourseOffer,
    CourseOfferItem, CreateCourseOfferData, UpdateCourseOfferData,
    fetchAdminLinkedinReviews, createAdminLinkedinReview, updateAdminLinkedinReview, deleteAdminLinkedinReview, fetchLinkedinSyncUrl, syncLinkedinOrgPosts,
    LinkedinReviewItem, CreateLinkedinReviewData, UpdateLinkedinReviewData,
    fetchPublicUpcomingBatches, fetchAdminUpcomingBatches, createAdminUpcomingBatch, updateAdminUpcomingBatch, deleteAdminUpcomingBatch,
    EnquiryItem, fetchAdminEnquiryById, fetchAdminEnquiries
} from '@/lib/admin-api';
import axios from 'axios';

export function extractApiErrorMessage(error: any): string {
    if (axios.isAxiosError(error)) {
        if (error.response) {
            const status = error.response.status;
            const data = error.response.data;

            if (status === 413) {
                return 'The content is too large (413). If you pasted a high-resolution image directly, please upload it via the image upload button or S3 instead.';
            }
            if (data && typeof data === 'object') {
                if (data.details && Array.isArray(data.details)) {
                    const detailMsgs = data.details
                        .map((d: any) => `${d.path ? `${d.path}: ` : ''}${d.message}`)
                        .join(', ');
                    return `Validation failed: ${detailMsgs}`;
                }
                if (Array.isArray(data.message)) {
                    return data.message.join(', ');
                }
                if (data.message && typeof data.message === 'string') {
                    return data.message;
                }
                if (data.error && typeof data.error === 'string') {
                    return data.error;
                }
            }
            if (status === 401) {
                return 'Session expired. Please log in again.';
            }
            if (status === 403) {
                return 'You do not have permission to perform this action.';
            }
            if (error.response.statusText) {
                return `${error.response.statusText} (${status})`;
            }
        }
        if (error.message) {
            return error.message;
        }
    }
    if (error instanceof Error) {
        return error.message;
    }
    return 'An unexpected error occurred';
}

interface AdminState {
    isLoading: boolean;
    error: string | null;
    successMessage: string | null;
    adminCategories: any[];
    adminCourses: any[];
    adminOffers: CourseOfferItem[];
    offersPagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    } | null;
    adminInterviewQuestions: any[];
    adminReviews: any[];
    categoryCourses: any[];
    courseSections: any[];
    coursePagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    } | null;
    interviewPagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    } | null;
    reviewPagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    } | null;

    adminContent: ContentItem[];
    contentPagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    } | null;
    currentContentItem: ContentItem | null;
    currentReviewItem: ReviewItem | null;
    currentEnquiryItem: EnquiryItem | null;
    adminEnquiries: EnquiryItem[];
    enquiriesPagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    } | null;

    adminUsers: UserItem[];
    usersPagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    } | null;

    adminPayments: any[];
    paymentsPagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    } | null;

    adminCourseTemplates: CourseTemplateItem[];

    adminSections: SectionItem[];
    sectionsPagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
        view: string;
    } | null;

    createCourse: (data: CourseRequestData) => Promise<{ success: boolean; message?: string }>;
    fetchCategories: (force?: boolean) => Promise<void>;
    createCategory: (data: { title: string; slug: string; position: number; image?: string; subtitle?: string; description?: string; categoryId?: string | null }) => Promise<{ success: boolean; message?: string }>;
    updateCategory: (id: string, data: { title?: string; slug?: string; position?: number; image?: string; subtitle?: string; description?: string }) => Promise<{ success: boolean; message?: string }>;
    fetchAllCourses: (page?: number, limit?: number, search?: string, category?: string) => Promise<void>;
    fetchCourseById: (id: string) => Promise<AdminCourse | null>;
    updateCourse: (id: string, data: CourseRequestData) => Promise<{ success: boolean; message?: string }>;
    deleteCourse: (id: string) => Promise<{ success: boolean; message?: string }>;
    fetchOffers: () => Promise<void>;
    fetchOffersList: (page?: number, limit?: number, search?: string, courseId?: string) => Promise<void>;
    fetchOfferById: (id: string) => Promise<CourseOfferItem | null>;
    createOfferItem: (data: CreateCourseOfferData) => Promise<{ success: boolean; message?: string }>;
    updateOfferItem: (id: string, data: UpdateCourseOfferData) => Promise<{ success: boolean; message?: string }>;
    deleteOfferItem: (id: string) => Promise<{ success: boolean; message?: string }>;
    fetchInterviewQuestions: (page?: number) => Promise<void>;
    fetchReviews: (page?: number, limit?: number, search?: string, force?: boolean) => Promise<void>;
    fetchReviewById: (id: string) => Promise<void>;
    fetchEnquiryById: (id: string) => Promise<EnquiryItem | null>;
    fetchEnquiries: (page?: number, limit?: number, search?: string) => Promise<void>;
    createReviewItem: (data: CreateReviewData) => Promise<{ success: boolean; message?: string }>;
    updateReviewItem: (id: string, data: UpdateReviewData) => Promise<{ success: boolean; message?: string }>;
    deleteReviewItem: (id: string) => Promise<{ success: boolean; message?: string }>;
    fetchCoursesByCategory: (categorySlug: string, page?: number) => Promise<void>;
    fetchCourseSections: (courseId: string) => Promise<void>;
    updateCourseSectionPositions: (courseId: string, positions: { id: string, position: number }[]) => Promise<boolean>;
    createCourseSectionItem: (data: { courseId: string; sectionId: string; title: string; view: string; content: string; position: number; section?: any }) => Promise<{ success: boolean; message?: string }>;
    updateCourseSectionItem: (id: string, data: { title?: string; view?: string; content?: string; position?: number }, courseId?: string) => Promise<{ success: boolean; message?: string }>;
    deleteCourseSectionItem: (id: string, courseId?: string) => Promise<{ success: boolean; message?: string }>;
    fetchContentList: (type: string, page?: number, limit?: number, search?: string) => Promise<void>;
    fetchContentById: (type: string, id: string) => Promise<void>;
    createContentItem: (type: string, data: CreateContentData) => Promise<{ success: boolean; message?: string }>;
    updateContentItem: (type: string, id: string, data: UpdateContentData) => Promise<{ success: boolean; message?: string }>;
    deleteContentItem: (type: string, id: string) => Promise<{ success: boolean; message?: string }>;

    fetchUsersList: (page?: number, limit?: number, search?: string) => Promise<void>;
    fetchUserById: (id: string) => Promise<UserItem | null>;
    createUserItem: (data: CreateUserData) => Promise<{ success: boolean; message?: string }>;
    updateUserItem: (id: string, data: UpdateUserData) => Promise<{ success: boolean; message?: string }>;
    deleteUserItem: (id: string) => Promise<{ success: boolean; message?: string }>;
    fetchPaymentsList: (page?: number, limit?: number, search?: string, status?: string, type?: 'gateway' | 'pending') => Promise<void>;

    fetchCourseTemplates: (force?: boolean) => Promise<void>;
    fetchCourseTemplateById: (id: string) => Promise<CourseTemplateItem | null>;
    updateCourseTemplate: (id: string, data: any) => Promise<{ success: boolean; message?: string }>;
    createCourseTemplate: (data: any) => Promise<{ success: boolean; message?: string }>;
    deleteCourseTemplate: (id: string) => Promise<{ success: boolean; message?: string }>;

    fetchSections: (page?: number, limit?: number, search?: string) => Promise<void>;
    fetchSectionById: (id: string) => Promise<SectionItem | null>;
    createSectionItem: (data: CreateSectionData) => Promise<{ success: boolean; message?: string }>;
    updateSectionItem: (id: string, data: Partial<CreateSectionData>) => Promise<{ success: boolean; message?: string }>;
    deleteSectionItem: (id: string) => Promise<{ success: boolean; message?: string }>;

    adminSeoPages: SeoPageItem[];
    seoPagesPagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    } | null;
    adminSeoSettings: SeoSettingItem[];
    seoSettingsPagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    } | null;
    adminSeoMetaTags: SeoMetaTagItem[];
    seoMetaTagsPagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    } | null;

    fetchSeoPages: (page?: number, limit?: number, search?: string) => Promise<void>;
    fetchSeoPageById: (id: string | number) => Promise<SeoPageItem | null>;
    createSeoPage: (data: any) => Promise<{ success: boolean; message?: string; data?: SeoPageItem }>;
    updateSeoPage: (id: string | number, data: any) => Promise<{ success: boolean; message?: string; data?: SeoPageItem }>;
    deleteSeoPage: (id: string | number) => Promise<{ success: boolean; message?: string }>;

    fetchSeoSettings: (page?: number, limit?: number, search?: string) => Promise<void>;
    fetchSeoSettingById: (id: string | number) => Promise<SeoSettingItem | null>;
    createSeoSetting: (data: any) => Promise<{ success: boolean; message?: string; data?: SeoSettingItem }>;
    updateSeoSetting: (id: string | number, data: any) => Promise<{ success: boolean; message?: string; data?: SeoSettingItem }>;
    deleteSeoSetting: (id: string | number) => Promise<{ success: boolean; message?: string }>;

    fetchSeoMetaTags: (page?: number, limit?: number, search?: string) => Promise<void>;
    fetchSeoMetaTagById: (id: string | number) => Promise<SeoMetaTagItem | null>;
    createSeoMetaTag: (data: any) => Promise<{ success: boolean; message?: string; data?: SeoMetaTagItem }>;
    updateSeoMetaTag: (id: string | number, data: any) => Promise<{ success: boolean; message?: string; data?: SeoMetaTagItem }>;
    deleteSeoMetaTag: (id: string | number) => Promise<{ success: boolean; message?: string }>;

    adminLinkedinReviews: LinkedinReviewItem[];
    linkedinReviewsPagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    } | null;

    fetchLinkedinReviews: (page?: number, limit?: number, search?: string, status?: string) => Promise<void>;
    createLinkedinReviewItem: (data: CreateLinkedinReviewData) => Promise<{ success: boolean; message?: string }>;
    updateLinkedinReviewItem: (id: string, data: UpdateLinkedinReviewData) => Promise<{ success: boolean; message?: string }>;
    deleteLinkedinReviewItem: (id: string) => Promise<{ success: boolean; message?: string }>;
    getLinkedinSyncUrl: () => Promise<string | null>;
    syncLinkedinReviews: () => Promise<{ success: boolean; message?: string }>;

    publicBatches: any[];
    fetchPublicBatches: (limit?: number) => Promise<any[]>;

    clearMessages: () => void;
}

export const useAdminStore = create<AdminState>((set, get) => ({
    isLoading: false,
    error: null,
    successMessage: null,
    adminCategories: [],
    adminCourses: [],
    adminOffers: [],
    offersPagination: null,
    adminInterviewQuestions: [],
    adminReviews: [],
    categoryCourses: [],
    courseSections: [],
    coursePagination: null,
    interviewPagination: null,
    reviewPagination: null,
    adminContent: [],
    contentPagination: null,
    currentContentItem: null,
    currentReviewItem: null,
    currentEnquiryItem: null,
    adminEnquiries: [],
    enquiriesPagination: null,
    adminUsers: [],
    usersPagination: null,
    adminPayments: [],
    paymentsPagination: null,
    adminCourseTemplates: [],
    adminSections: [],
    sectionsPagination: null,
    adminSeoPages: [],
    seoPagesPagination: null,
    adminSeoSettings: [],
    seoSettingsPagination: null,
    adminSeoMetaTags: [],
    seoMetaTagsPagination: null,
    adminLinkedinReviews: [],
    linkedinReviewsPagination: null,

    createCourse: async (data: CourseRequestData) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await createCourse(data);
            if (response.success) {
                set({ isLoading: false, successMessage: response.message || 'Course created successfully' });
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Failed to create course');
        } catch (error: any) {
            let message = 'An unexpected error occurred';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    fetchCategories: async (force = false) => {
        if (!force && get().adminCategories.length > 0) return;
        set({ isLoading: true, error: null });
        try {
            const response = await fetchAdminCategories();
            if (response.success) {
                set({ adminCategories: response.data || [], isLoading: false });
            }
        } catch (error: any) {
            set({ isLoading: false });
        }
    },

    createCategory: async (data) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await createAdminCategory(data);
            if (response.success) {
                const newItem = response.data;
                set((state) => ({
                    adminCategories: newItem ? [...state.adminCategories, newItem] : state.adminCategories,
                    isLoading: false,
                    successMessage: 'Category created successfully'
                }));
                return { success: true, message: 'Category created successfully', data: newItem };
            }
            throw new Error(response.message || 'Failed to create category');
        } catch (error: any) {
            const message = axios.isAxiosError(error) && error.response
                ? error.response.data?.message || 'An unexpected error occurred'
                : error instanceof Error ? error.message : 'An unexpected error occurred';
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    updateCategory: async (id, data) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await updateAdminCategory(id, data);
            if (response.success) {
                const updatedCategory = response.data || data;
                set((state) => ({
                    adminCategories: state.adminCategories.map((cat: any) =>
                        cat.id === id ? { ...cat, ...data, ...updatedCategory } : cat
                    ),
                    isLoading: false,
                    successMessage: 'Category updated successfully'
                }));
                return { success: true, message: 'Category updated successfully', data: updatedCategory };
            }
            throw new Error(response.message || 'Failed to update category');
        } catch (error: any) {
            const message = axios.isAxiosError(error) && error.response
                ? error.response.data?.message || 'An unexpected error occurred'
                : error instanceof Error ? error.message : 'An unexpected error occurred';
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    fetchAllCourses: async (page?: number, limit?: number, search?: string, category?: string) => {
        if (page === undefined && !search && !category && get().adminCourses.length > 0) return;
        if (get().isLoading) return;
        set({ isLoading: true, error: null });
        try {
            if (page !== undefined) {
                const response = await fetchAdminCourses(page, limit || 10, search, category);
                if (response.success) {
                    set({
                        adminCourses: response.data?.items || response.data?.courses || [],
                        coursePagination: response.data?.pagination || null,
                        isLoading: false
                    });
                } else {
                    set({ isLoading: false });
                }
            } else {
                // Fetch page 1 with larger limit to get all for dropdowns
                const response = await fetchAdminCourses(1, 100, search, category);
                if (response.success) {
                    let allItems = response.data?.items || response.data?.courses || [];
                    const pagination = response.data?.pagination || null;

                    if (pagination && pagination.totalPages > 1) {
                        const promises = [];
                        for (let p = 2; p <= pagination.totalPages; p++) {
                            promises.push(fetchAdminCourses(p, 100, search, category));
                        }
                        const results = await Promise.all(promises);
                        results.forEach(res => {
                            if (res.success) {
                                const items = res.data?.items || res.data?.courses || [];
                                allItems = [...allItems, ...items];
                            }
                        });
                    }

                    set({
                        adminCourses: allItems,
                        coursePagination: pagination,
                        isLoading: false
                    });
                } else {
                    set({ isLoading: false });
                }
            }
        } catch (error: any) {
            set({ isLoading: false });
        }
    },


    fetchCourseById: async (id: string) => {
        set({ isLoading: true, error: null });
        try {
            const response = await fetchAdminCourseById(id);
            if (response.success && response.data) {
               
                const sections = (response.data as any).courseSections;
                if (Array.isArray(sections)) {
                    set({ courseSections: sections, isLoading: false });
                } else {
                    set({ isLoading: false });
                }
                return response.data;
            }
            throw new Error(response.message || 'Failed to fetch course');
        } catch (error: any) {
            let message = 'An unexpected error occurred';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return null;
        }
    },

    updateCourse: async (id: string, data: CourseRequestData) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const payload = { ...data };
            if (!payload.courseSections) {
                const currentSections = get().courseSections || [];
                const belongsToThisCourse = currentSections.length > 0 &&
                    currentSections.every((s: any) => s.courseId === id || s.course_id === id);

                if (belongsToThisCourse) {
                    payload.courseSections = currentSections;
                } else {
                    try {
                        const courseRes = await fetchAdminCourseById(id);
                        if (courseRes.success && courseRes.data) {
                            const sections = (courseRes.data as any).courseSections;
                            if (Array.isArray(sections) && sections.length > 0) {
                                payload.courseSections = sections;
                            }
                        }
                    } catch (e) {
                        console.error("Failed to fetch existing course sections for update", e);
                    }
                }
            }

            const response = await updateAdminCourse(id, payload);
            if (response.success) {
                const freshSections = (response.data as any)?.courseSections;
                set({
                    courseSections: Array.isArray(freshSections) ? freshSections : (payload.courseSections || []),
                    isLoading: false,
                    successMessage: response.message || 'Course updated successfully'
                });
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Failed to update course');
        } catch (error: any) {
            let message = 'An unexpected error occurred';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    deleteCourse: async (id: string) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await deleteAdminCourse(id);
            if (response.success) {
                set({ isLoading: false, successMessage: response.message || 'Course deleted successfully' });
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Failed to delete course');
        } catch (error: any) {
            let message = 'An unexpected error occurred';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    fetchOffers: async () => {
        set({ isLoading: true, error: null });
        try {
            const response = await fetchAdminCourseOffers(1, 100);
            if (response.success && response.data) {
                set({ 
                    adminOffers: response.data.items || [], 
                    offersPagination: response.data.pagination || null,
                    isLoading: false 
                });
            } else {
                set({ isLoading: false });
            }
        } catch (error: any) {
            set({ adminOffers: [], isLoading: false });
        }
    },

    fetchOffersList: async (page = 1, limit = 10, search?: string, courseId?: string) => {
        set({ isLoading: true, error: null });
        try {
            const response = await fetchAdminCourseOffers(page, limit, search, courseId);
            if (response.success && response.data) {
                set({ 
                    adminOffers: response.data.items || [], 
                    offersPagination: response.data.pagination || null,
                    isLoading: false 
                });
            } else {
                set({ isLoading: false });
            }
        } catch (error: any) {
            set({ isLoading: false, error: 'Failed to load offers list' });
        }
    },

    fetchOfferById: async (id: string) => {
        set({ isLoading: true, error: null });
        try {
            const response = await fetchAdminCourseOfferById(id);
            set({ isLoading: false });
            if (response.success && response.data) {
                return response.data;
            }
            return null;
        } catch (error: any) {
            set({ isLoading: false });
            return null;
        }
    },

    createOfferItem: async (data: CreateCourseOfferData) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await createAdminCourseOffer(data);
            if (response.success) {
                set({ isLoading: false, successMessage: response.message || 'Offer created successfully' });
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Failed to create offer');
        } catch (error: any) {
            let message = 'An unexpected error occurred';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    updateOfferItem: async (id: string, data: UpdateCourseOfferData) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await updateAdminCourseOffer(id, data);
            if (response.success) {
                set({ isLoading: false, successMessage: response.message || 'Offer updated successfully' });
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Failed to update offer');
        } catch (error: any) {
            let message = 'An unexpected error occurred';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    deleteOfferItem: async (id: string) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await deleteAdminCourseOffer(id);
            if (response.success) {
                set({ isLoading: false, successMessage: response.message || 'Offer deleted successfully' });
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Failed to delete offer');
        } catch (error: any) {
            let message = 'An unexpected error occurred';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    fetchInterviewQuestions: async (page = 1) => {
        if (get().adminInterviewQuestions.length > 0 && page === 1) return;
        set({ isLoading: true, error: null });
        try {
            const response = await fetchAdminInterviewQuestions(page);
            if (response.success) {
                const items = response.data?.items || [];
                const pagination = response.data?.pagination || null;
                set({
                    adminInterviewQuestions: items,
                    interviewPagination: pagination,
                    isLoading: false
                });
            }
        } catch (error: any) {
            set({ isLoading: false });
        }
    },

    fetchReviews: async (page = 1, limit = 12, search?: string, force = false) => {
        if (get().adminReviews.length > 0 && page === 1 && !search && !force) return;
        set({ isLoading: true, error: null });
        try {
            const response = await fetchAdminReviews(page, limit, search);
            if (response.success) {
                const items = response.data?.items || [];
                const pagination = response.data?.pagination || null;
                set({
                    adminReviews: items,
                    reviewPagination: pagination,
                    isLoading: false
                });
            }
        } catch (error: any) {
            set({ isLoading: false });
        }
    },

    fetchReviewById: async (id: string) => {
        set({ isLoading: true, error: null, currentReviewItem: null });
        try {
            const response = await fetchAdminReviewById(id);
            if (response.success) {
                set({ currentReviewItem: response.data || null, isLoading: false });
            }
        } catch (error: any) {
            set({ isLoading: false });
        }
    },

    fetchEnquiryById: async (id: string) => {
        set({ isLoading: true, error: null, currentEnquiryItem: null });
        try {
            const response = await fetchAdminEnquiryById(id);
            set({ isLoading: false });
            if (response.success && response.data) {
                set({ currentEnquiryItem: response.data });
                return response.data;
            }
            return null;
        } catch (error: any) {
            set({ isLoading: false });
            return null;
        }
    },

    fetchEnquiries: async (page = 1, limit = 10, search?: string) => {
        set({ isLoading: true, error: null });
        try {
            const response = await fetchAdminEnquiries(page, limit, search);
            if (response.success && response.data) {
                set({
                    adminEnquiries: response.data.items || (response.data as any).enquiries || [],
                    enquiriesPagination: response.data.pagination || null,
                    isLoading: false
                });
            } else {
                set({ isLoading: false });
            }
        } catch (error: any) {
            set({ isLoading: false, error: "Failed to fetch enquiries" });
        }
    },

    createReviewItem: async (data: CreateReviewData) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await createAdminReview(data);
            if (response.success) {
                set({ isLoading: false, successMessage: response.message || 'Review created successfully' });
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Failed to create review');
        } catch (error: any) {
            let message = 'An unexpected error occurred';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    updateReviewItem: async (id: string, data: UpdateReviewData) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await updateAdminReview(id, data);
            if (response.success) {
                set({ isLoading: false, successMessage: response.message || 'Review updated successfully' });
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Failed to update review');
        } catch (error: any) {
            let message = 'An unexpected error occurred';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    deleteReviewItem: async (id: string) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await deleteAdminReview(id);
            if (response.success) {
                set({ isLoading: false, successMessage: response.message || 'Review deleted successfully' });
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Failed to delete review');
        } catch (error: any) {
            let message = 'An unexpected error occurred';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    fetchCoursesByCategory: async (categorySlug: string, page = 1) => {
        set({ isLoading: true, error: null });
        try {
            const response = await fetchAdminCoursesByCategory(categorySlug, page);
            if (response.success) {
                const items = response.data?.items || [];
                const pagination = response.data?.pagination || null;
                set({
                    categoryCourses: items,
                    coursePagination: pagination,
                    isLoading: false
                });
            }
        } catch (error: any) {
            set({ isLoading: false });
        }
    },

    fetchCourseSections: async (courseId: string) => {
        set({ isLoading: true, error: null });
        try {
            const response = await fetchAdminCourseSections(courseId);
            if (response.success) {
                const rawSections = response.data || [];
                const sortedSections = rawSections.map((sec: any) => {
                    let consolidatedContentStr = "[]";
                    
                    const hasContent = (c: any) => {
                      if (!c) return false;
                      if (typeof c === 'string') {
                        return c.trim() !== "" && c !== "[]";
                      }
                      if (Array.isArray(c)) {
                        return c.length > 0;
                      }
                      return false;
                    };

                    if (hasContent(sec.content)) {
                        consolidatedContentStr = typeof sec.content === 'string' ? sec.content : JSON.stringify(sec.content);
                    } else if (hasContent(sec.section?.content)) {
                        consolidatedContentStr = typeof sec.section.content === 'string' ? sec.section.content : JSON.stringify(sec.section.content);
                    }

                    return {
                        ...sec,
                        id: sec.id,
                        title: sec.title,
                        content: consolidatedContentStr,
                        view: sec.view || sec.views || "title-description",
                        position: Number(sec.position || 0),
                        sectionId: sec.sectionId || sec.section_id || sec.linked_section_id || "",
                        courseId: sec.courseId || sec.course_id || "",
                        section: sec.section || {
                            id: sec.section_id || sec.sectionId || "",
                            title: sec.title || ""
                        }
                    };
                }).sort((a: any, b: any) => a.position - b.position);

                set({ courseSections: sortedSections, isLoading: false });
            } else {
                set({ isLoading: false });
            }
        } catch (error: any) {
            set({ isLoading: false });
        }
    },

    updateCourseSectionPositions: async (courseId: string, positions: { id: string, position: number }[]) => {
        set({ isLoading: true, error: null });
        try {
            const currentSections = get().courseSections || [];
            const updatedSections = currentSections.map((s: any) => {
                const posObj = positions.find(p => p.id === s.id || p.id === s.sectionId || p.id === s.section_id);
                if (posObj) {
                    return { ...s, position: posObj.position };
                }
                return s;
            }).sort((a: any, b: any) => a.position - b.position);

     
            const response = await updateSectionPositions(courseId, positions);
            if (response.success) {
                set({
                    courseSections: updatedSections,
                    isLoading: false,
                    successMessage: 'Section positions updated successfully'
                });
                return true;
            }
            throw new Error('Failed to update positions');
        } catch (error: any) {
            set({ isLoading: false, error: error.message });
            return false;
        }
    },

    fetchContentList: async (type: string, page = 1, limit = 10, search?: string) => {
        set({ isLoading: true, error: null });
        try {
            const response = await fetchAdminContentList(type, page, limit, search);
            if (response.success) {
                const items = response.data?.items || [];
                const pagination = response.data?.pagination || null;
                set({
                    adminContent: items,
                    contentPagination: pagination,
                    isLoading: false
                });
            }
        } catch (error: any) {
            set({ isLoading: false });
        }
    },

    fetchContentById: async (type: string, id: string) => {
        set({ isLoading: true, error: null, currentContentItem: null });
        try {
            const response = await fetchAdminContentById(type, id);
            if (response.success) {
                set({
                    currentContentItem: response.data || null,
                    isLoading: false
                });
            }
        } catch (error: any) {
            set({ isLoading: false });
        }
    },

    createContentItem: async (type: string, data: CreateContentData) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await createAdminContent(type, data);
            if (response.success) {
                set({ isLoading: false, successMessage: response.message || 'Content created successfully' });
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Failed to create content');
        } catch (error: any) {
            const message = extractApiErrorMessage(error);
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    updateContentItem: async (type: string, id: string, data: UpdateContentData) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await updateAdminContent(type, id, data);
            if (response.success) {
                set({ isLoading: false, successMessage: response.message || 'Content updated successfully' });
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Failed to update content');
        } catch (error: any) {
            const message = extractApiErrorMessage(error);
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    deleteContentItem: async (type: string, id: string) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await deleteAdminContent(type, id);
            if (response.success) {
                set({ isLoading: false, successMessage: response.message || 'Content deleted successfully' });
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Failed to delete content');
        } catch (error: any) {
            const message = extractApiErrorMessage(error);
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    fetchUsersList: async (page = 1, limit = 10, search?: string) => {
        set({ isLoading: true, error: null });
        try {
            const response = await fetchAdminUsersList(page, limit, search);
            if (response.success) {
                let items = [];
                let pagination = null;

                if (Array.isArray(response.data)) {
                    items = response.data;
                } else if (response.data && response.data.items) {
                    items = response.data.items;
                    pagination = response.data.pagination;
                } else if (response.data && response.data.users) {
                    items = response.data.users;
                    pagination = response.data.pagination || null;
                }

                set({
                    adminUsers: items,
                    usersPagination: pagination,
                    isLoading: false
                });
            }
        } catch (error: any) {
            set({ isLoading: false });
        }
    },

    fetchPaymentsList: async (page = 1, limit = 10, search?: string, status?: string, type: 'gateway' | 'pending' = 'gateway') => {
        set({ isLoading: true, error: null });
        try {
            const response = await fetchAdminPaymentsList(page, limit, search, status, type);
            console.log("[useAdminStore:fetchPaymentsList] API Response:", response);
            if (response && response.success) {
                let items: any[] = [];
                let pagination = null;
                const dataPayload = response.data;

                if (Array.isArray(dataPayload)) {
                    items = dataPayload;
                } else if (dataPayload && Array.isArray(dataPayload.data)) {
                    items = dataPayload.data;
                    pagination = dataPayload.pagination || (response as any).pagination || null;
                } else if (dataPayload && Array.isArray(dataPayload.items)) {
                    items = dataPayload.items;
                    pagination = dataPayload.pagination || null;
                } else if (dataPayload && Array.isArray(dataPayload.payments)) {
                    items = dataPayload.payments;
                    pagination = dataPayload.pagination || null;
                } else if (response && Array.isArray((response as any).payments)) {
                    items = (response as any).payments;
                    pagination = (response as any).pagination || null;
                } else if (response && Array.isArray((response as any).items)) {
                    items = (response as any).items;
                    pagination = (response as any).pagination || null;
                } else if (response && Array.isArray((response as any).data)) {
                    items = (response as any).data;
                    pagination = (response as any).pagination || null;
                } else if (Array.isArray(response)) {
                    items = response;
                }

                set({
                    adminPayments: items,
                    paymentsPagination: pagination,
                    isLoading: false
                });
            } else {
                set({
                    error: response?.message || "Failed to load payments",
                    isLoading: false
                });
            }
        } catch (error: any) {
            console.error("[useAdminStore:fetchPaymentsList] Error:", error);
            const errMsg = error.response?.data?.message || error.message || "Failed to fetch payments";
            set({ error: errMsg, isLoading: false });
        }
    },

    fetchUserById: async (id: string) => {
        set({ isLoading: true, error: null });
        try {
            const response = await fetchAdminUserById(id);
            set({ isLoading: false });
            if (response.success && response.data) {
                return response.data;
            }
            return null;
        } catch (error: any) {
            set({ isLoading: false });
            return null;
        }
    },

    createUserItem: async (data: CreateUserData) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await createAdminUser(data);
            if (response.success) {
                set({ isLoading: false, successMessage: response.message || 'User created successfully' });
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Failed to create user');
        } catch (error: any) {
            let message = 'An unexpected error occurred';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
                if (error.response.data?.details && Array.isArray(error.response.data.details)) {
                    const detailMessages = error.response.data.details.map((d: any) => `${d.path}: ${d.message}`).join('\n');
                    message = `${message}:\n${detailMessages}`;
                }
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    updateUserItem: async (id: string, data: UpdateUserData) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await updateAdminUser(id, data);
            if (response.success) {
                set({ isLoading: false, successMessage: response.message || 'User updated successfully' });
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Failed to update user');
        } catch (error: any) {
            let message = 'An unexpected error occurred';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
                if (error.response.data?.details && Array.isArray(error.response.data.details)) {
                    const detailMessages = error.response.data.details.map((d: any) => `${d.path}: ${d.message}`).join('\n');
                    message = `${message}:\n${detailMessages}`;
                }
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    deleteUserItem: async (id: string) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await deleteAdminUser(id);
            if (response.success) {
                set({ isLoading: false, successMessage: response.message || 'User deleted successfully' });
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Failed to delete user');
        } catch (error: any) {
            let message = 'An unexpected error occurred';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    fetchCourseTemplates: async (force = false) => {
        if (!force && get().adminCourseTemplates.length > 0) return;
        set({ isLoading: true, error: null });
        try {
            const response = await fetchAdminCourseTemplates();
            if (response.success) {
                const templates = response.data || [];
                set({ adminCourseTemplates: templates, isLoading: false });

                for (const template of templates) {
                    let needsMigration = false;
                    let courseDetails = {};
                    let courseSections: any[] = [];

                    if (template && template.data) {
                        let parsedData = template.data;
                        if (typeof parsedData === 'string') {
                            try {
                                parsedData = JSON.parse(parsedData);
                            } catch { }
                        }
                        if (typeof parsedData === 'object' && parsedData !== null) {
                            courseDetails = parsedData.courseDetails || {};
                            courseSections = parsedData.courseSections || [];
                        }
                    }

                    if (Array.isArray(courseSections) && courseSections.length > 0) {
                        const migratedSections = courseSections.map((sec: any) => {
                            const sId = sec.section_id || sec.sectionId || sec.section?.id || sec.section?.section_id;
                            if (sId && (!sec.section_id || !sec.sectionId)) {
                                needsMigration = true;
                            }
                            return {
                                ...sec,
                                section_id: sId,
                                sectionId: sId,
                                section: sec.section ? {
                                    ...sec.section,
                                    id: sId,
                                    section_id: sId
                                } : null
                            };
                        });

                        if (needsMigration) {
                            console.log(`[Migration] Migrating course template "${template.title}" (${template.id}) to include top-level section_id properties.`);
                            const payload = {
                                title: template.title,
                                courseDetails,
                                courseSections: migratedSections
                            };
                            updateAdminCourseTemplate(template.id, payload).then((res) => {
                                if (res.success) {
                                    console.log(`[Migration] Successfully updated course template "${template.title}"`);
                                    fetchAdminCourseTemplates().then((refreshRes) => {
                                        if (refreshRes.success) {
                                            set({ adminCourseTemplates: refreshRes.data || [] });
                                        }
                                    });
                                }
                            }).catch(err => {
                                console.error(`[Migration] Failed to migrate template "${template.title}":`, err);
                            });
                        }
                    }
                }
            } else {
                set({ isLoading: false });
            }
        } catch (error: any) {
            let message = 'An unexpected error occurred';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
        }
    },

    fetchCourseTemplateById: async (id: string) => {
        set({ isLoading: true, error: null });
        try {
            const response = await fetchAdminCourseTemplateById(id);
            if (response.success && response.data) {
                set({ isLoading: false });
                return response.data;
            }
            throw new Error(response.message || 'Failed to fetch course template');
        } catch (error: any) {
            let message = 'An unexpected error occurred';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return null;
        }
    },

    updateCourseTemplate: async (id: string, data: any) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await updateAdminCourseTemplate(id, data);
            if (response.success) {
                set({ isLoading: false, successMessage: response.message || 'Course template updated successfully' });
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Failed to update course template');
        } catch (error: any) {
            let message = 'An unexpected error occurred';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    createCourseTemplate: async (data: any) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await createAdminCourseTemplate(data);
            if (response.success) {
                set({ isLoading: false, successMessage: response.message || 'Course template created successfully' });
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Failed to create course template');
        } catch (error: any) {
            let message = 'An unexpected error occurred';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    deleteCourseTemplate: async (id: string) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await deleteAdminCourseTemplate(id);
            if (response.success) {
                set({ isLoading: false, successMessage: response.message || 'Course template deleted successfully' });
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Failed to delete course template');
        } catch (error: any) {
            let message = 'An unexpected error occurred';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    // fetchSections: async (page = 1, limit = 10, search?: string) => {
    //     set({ isLoading: true, error: null });
    //     try {
    //         const response = await fetchAdminSections(page, limit, search);
    //         if (response.success) {
    //             set({ 
    //                 adminSections: response.data?.items || response.data?.sections || (Array.isArray(response.data) ? response.data : []), 
    //                 sectionsPagination: response.data?.pagination || null, 
    //                 isLoading: false 
    //             });
    //         } else {
    //             set({ isLoading: false });
    //         }
    //     } catch (error: any) {
    //         let message = 'An unexpected error occurred';
    //         if (axios.isAxiosError(error) && error.response) {
    //             message = error.response.data?.message || message;
    //         } else if (error instanceof Error) {
    //             message = error.message;
    //         }
    //         set({ error: message, isLoading: false });
    //     }
    // },
    fetchSections: async (page = 1, limit = 10, search?: string) => {
        if (get().adminSections.length > 0 && page === 1 && !search) return;
        set({ isLoading: true, error: null });
        try {
            const response = await fetchAdminSections(page, limit, search);
            if (response.success) {
                set({
                    adminSections: response.data?.items || response.data?.sections || (Array.isArray(response.data) ? response.data : []),
                    sectionsPagination: response.data?.pagination || null,
                    isLoading: false
                });
            } else {
                set({ isLoading: false });
            }
        } catch (error: any) {
            set({ isLoading: false, error: error?.message });
        }
    },
    fetchSectionById: async (id: string) => {
        set({ isLoading: true, error: null });
        try {
            const response = await fetchAdminSectionById(id);
            if (response.success && response.data) {
                set({ isLoading: false });
                return response.data;
            }
            throw new Error(response.message || 'Failed to fetch section');
        } catch (error: any) {
            let message = 'An unexpected error occurred';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return null;
        }
    },

    createSectionItem: async (data: CreateSectionData) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await createAdminSection(data);
            if (response.success) {
                set({ isLoading: false, successMessage: response.message || 'Section created successfully' });
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Failed to create section');
        } catch (error: any) {
            let message = 'An unexpected error occurred';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    // updateSectionItem: async (id: string, data: Partial<CreateSectionData>) => {
    //     set({ isLoading: true, error: null, successMessage: null });
    //     try {
    //         const response = await updateAdminSection(id, data);
    //         if (response.success) {
    //             set({ isLoading: false, successMessage: response.message || 'Section updated successfully' });
    //             return { success: true, message: response.message };
    //         }
    //         throw new Error(response.message || 'Failed to update section');
    //     } catch (error: any) {
    //         let message = 'An unexpected error occurred';
    //         if (axios.isAxiosError(error) && error.response) {
    //             message = error.response.data?.message || message;
    //         } else if (error instanceof Error) {
    //             message = error.message;
    //         }
    //         set({ error: message, isLoading: false });
    //         return { success: false, message };
    //     }
    // },
    updateSectionItem: async (id: string, data: Partial<CreateSectionData>) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            // Hits PATCH /api/v1/admin/sections/:id directly
            const response = await updateAdminSection(id, data);
            if (response.success) {
                set({ isLoading: false, successMessage: response.message || 'Section definition adjusted' });
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Failed to update section definition');
        } catch (error: any) {
            set({ error: error.message, isLoading: false });
            return { success: false, message: error.message };
        }
    },
    deleteSectionItem: async (id: string) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await deleteAdminSection(id);
            if (response.success) {
                set({ isLoading: false, successMessage: response.message || 'Section deleted successfully' });
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Failed to delete section');
        } catch (error: any) {
            let message = 'An unexpected error occurred';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    createCourseSectionItem: async (data: { courseId: string; sectionId: string; title: string; view: string; content: string; position: number; section?: any }) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const courseId = data.courseId;

     
            const courseResponse = await fetchAdminCourseById(courseId);
            if (!courseResponse.success || !courseResponse.data) {
                throw new Error('Could not load course data for section create');
            }
            const liveCourse = courseResponse.data;

            const currentSections = get().courseSections || [];

            const newSection = {
                courseId: courseId,
                course_id: courseId,
                sectionId: data.sectionId,
                section_id: data.sectionId,
                title: data.title,
                view: data.view,
                content: data.content || "[]",
                position: data.position ?? currentSections.length,
                section: data.section || null
            };

            const updatedSections = [...currentSections, newSection].sort((a: any, b: any) => a.position - b.position);

            const response = await updateAdminCourse(courseId, {
                ...liveCourse,
                courseSections: updatedSections
            } as any);
            if (response.success) {
                const freshSections = (response.data as any)?.courseSections;
                set({
                    courseSections: Array.isArray(freshSections) ? freshSections : updatedSections,
                    isLoading: false,
                    successMessage: 'Course section created successfully'
                });
                return { success: true, message: 'Course section created successfully' };
            }
            throw new Error(response.message || 'Failed to create course section');
        } catch (error: any) {
            let message = 'An unexpected error occurred';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    updateCourseSectionItem: async (id: string, data: { title?: string; view?: string; content?: string; position?: number }, courseId?: string) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const currentSections = get().courseSections || [];
            const targetSection = currentSections.find((s: any) => s.id === id || s.sectionId === id || s.section_id === id);
            const resolvedCourseId = courseId || targetSection?.courseId || targetSection?.course_id;

            if (!resolvedCourseId) {
                throw new Error('Course ID not found for the section update');
            }

            // Fetch the full live course so we can spread all required fields
            // (e.g. `description`) into the PATCH payload and avoid the NOT NULL error.
            const courseResponse = await fetchAdminCourseById(resolvedCourseId);
            if (!courseResponse.success || !courseResponse.data) {
                throw new Error('Could not load course data for section update');
            }
            const liveCourse = courseResponse.data;

            // Build updatedSections from the LIVE server sections (matching by sectionId)
            // so we always send current IDs that the backend knows about.
            const liveSections: any[] = (liveCourse as any).courseSections || currentSections;
            const updatedSections = liveSections.map((s: any) => {
                const isTarget =
                    s.id === id ||
                    s.sectionId === id ||
                    s.sectionid === id;

                if (isTarget) {
                    return { ...s, ...data, courseId: resolvedCourseId, course_id: resolvedCourseId };
                }
                return s;
            });

            const response = await updateAdminCourse(resolvedCourseId, {
                ...liveCourse,
                courseSections: updatedSections
            } as any);
            if (response.success) {
                // The backend recreates sections with new IDs and may reset content.
                // Re-apply our edit on top of the fresh server sections by matching sectionId.
                const freshSections: any[] = (response.data as any)?.courseSections;
                let finalSections = updatedSections;
                if (Array.isArray(freshSections)) {
                    finalSections = freshSections.map((fresh: any) => {
                        const wasTarget =
                            targetSection &&
                            (fresh.sectionId === targetSection.sectionId ||
                                fresh.id === targetSection.id);
                        if (wasTarget) {
                            return { ...fresh, ...data };
                        }
                        return fresh;
                    });
                }
                set({ courseSections: finalSections, isLoading: false, successMessage: 'Course section updated successfully' });
                return { success: true, message: 'Course section updated successfully' };
            }
            throw new Error(response.message || 'Failed to update course section');

        } catch (error: any) {
            let message = 'An unexpected error occurred';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    deleteCourseSectionItem: async (id: string, courseId?: string) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const currentSections = get().courseSections || [];
            const targetSection = currentSections.find((s: any) => s.id === id || s.sectionId === id || s.section_id === id);
            const resolvedCourseId = courseId || targetSection?.courseId || targetSection?.course_id;

            if (!resolvedCourseId) {
                throw new Error('Course ID not found for the section deletion');
            }

            // Fetch the full live course so we can spread all required fields
            // (e.g. `description`) into the PATCH payload and avoid the NOT NULL error.
            const courseResponse = await fetchAdminCourseById(resolvedCourseId);
            if (!courseResponse.success || !courseResponse.data) {
                throw new Error('Could not load course data for section deletion');
            }
            const liveCourse = courseResponse.data;

            const remainingSections = currentSections
                .filter((s: any) => s.id !== id && s.sectionId !== id && s.section_id !== id)
                .map((s: any, idx: number) => ({ ...s, position: idx }));

            const response = await updateAdminCourse(resolvedCourseId, {
                ...liveCourse,
                courseSections: remainingSections
            } as any);
            if (response.success) {
                const freshSections = (response.data as any)?.courseSections;
                set({
                    courseSections: Array.isArray(freshSections) ? freshSections : remainingSections,
                    isLoading: false,
                    successMessage: 'Course section deleted successfully'
                });
                return { success: true, message: 'Course section deleted successfully' };
            }
            throw new Error(response.message || 'Failed to delete course section');
        } catch (error: any) {
            let message = 'An unexpected error occurred';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    fetchSeoPages: async (page = 1, limit = 10, search?: string) => {
        if (get().adminSeoPages.length > 0 && page === 1 && !search) return;
        set({ isLoading: true, error: null });
        try {
            const response = await fetchAdminSeoPages(page, limit, search);
            if (response.success) {
                set({
                    adminSeoPages: response.data?.items || response.data?.pages || response.data || [],
                    seoPagesPagination: response.data?.pagination || null,
                    isLoading: false
                });
            } else {
                set({ isLoading: false });
            }
        } catch (error: any) {
            set({ isLoading: false });
        }
    },
    fetchSeoPageById: async (id: string | number) => {
        set({ isLoading: true, error: null });
        try {
            const response = await fetchAdminSeoPageById(id);
            set({ isLoading: false });
            if (response.success) {
                return response.data || null;
            }
            return null;
        } catch (error: any) {
            set({ isLoading: false });
            return null;
        }
    },
    createSeoPage: async (data: any) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await createAdminSeoPage(data);
            if (response.success) {
                set({ isLoading: false, successMessage: 'SEO page created successfully' });
                return { success: true, message: 'SEO page created successfully', data: response.data };
            }
            throw new Error(response.message || 'Failed to create SEO page');
        } catch (error: any) {
            const message = axios.isAxiosError(error) && error.response
                ? error.response.data?.message || 'An unexpected error occurred'
                : error instanceof Error ? error.message : 'An unexpected error occurred';
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },
    updateSeoPage: async (id: string | number, data: any) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await updateAdminSeoPage(id, data);
            if (response.success) {
                set({ isLoading: false, successMessage: 'SEO page updated successfully' });
                return { success: true, message: 'SEO page updated successfully', data: response.data };
            }
            throw new Error(response.message || 'Failed to update SEO page');
        } catch (error: any) {
            const message = axios.isAxiosError(error) && error.response
                ? error.response.data?.message || 'An unexpected error occurred'
                : error instanceof Error ? error.message : 'An unexpected error occurred';
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },
    deleteSeoPage: async (id: string | number) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await deleteAdminSeoPage(id);
            if (response.success) {
                set({ isLoading: false, successMessage: 'SEO page deleted successfully' });
                return { success: true, message: 'SEO page deleted successfully' };
            }
            throw new Error(response.message || 'Failed to delete SEO page');
        } catch (error: any) {
            const message = axios.isAxiosError(error) && error.response
                ? error.response.data?.message || 'An unexpected error occurred'
                : error instanceof Error ? error.message : 'An unexpected error occurred';
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    fetchSeoSettings: async (page = 1, limit = 20, search?: string) => {
        if (get().adminSeoSettings.length > 0 && page === 1 && !search) return;
        set({ isLoading: true, error: null });
        try {
            const response = await fetchAdminSeoSettings(page, limit, search);
            if (response.success) {
                set({
                    adminSeoSettings: response.data?.items || response.data?.settings || response.data || [],
                    seoSettingsPagination: response.data?.pagination || null,
                    isLoading: false
                });
            } else {
                set({ isLoading: false });
            }
        } catch (error: any) {
            set({ isLoading: false });
        }
    },
    fetchSeoSettingById: async (id: string | number) => {
        set({ isLoading: true, error: null });
        try {
            const response = await fetchAdminSeoSettingById(id);
            set({ isLoading: false });
            if (response.success) {
                return response.data || null;
            }
            return null;
        } catch (error: any) {
            set({ isLoading: false });
            return null;
        }
    },
    createSeoSetting: async (data: any) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await createAdminSeoSetting(data);
            if (response.success) {
                set({ isLoading: false, successMessage: 'SEO setting created successfully' });
                return { success: true, message: 'SEO setting created successfully', data: response.data };
            }
            throw new Error(response.message || 'Failed to create SEO setting');
        } catch (error: any) {
            const message = axios.isAxiosError(error) && error.response
                ? error.response.data?.message || 'An unexpected error occurred'
                : error instanceof Error ? error.message : 'An unexpected error occurred';
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },
    updateSeoSetting: async (id: string | number, data: any) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await updateAdminSeoSetting(id, data);
            if (response.success) {
                set({ isLoading: false, successMessage: 'SEO setting updated successfully' });
                return { success: true, message: 'SEO setting updated successfully', data: response.data };
            }
            throw new Error(response.message || 'Failed to update SEO setting');
        } catch (error: any) {
            const message = axios.isAxiosError(error) && error.response
                ? error.response.data?.message || 'An unexpected error occurred'
                : error instanceof Error ? error.message : 'An unexpected error occurred';
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },
    deleteSeoSetting: async (id: string | number) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await deleteAdminSeoSetting(id);
            if (response.success) {
                set({ isLoading: false, successMessage: 'SEO setting deleted successfully' });
                return { success: true, message: 'SEO setting deleted successfully' };
            }
            throw new Error(response.message || 'Failed to delete SEO setting');
        } catch (error: any) {
            const message = axios.isAxiosError(error) && error.response
                ? error.response.data?.message || 'An unexpected error occurred'
                : error instanceof Error ? error.message : 'An unexpected error occurred';
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    fetchSeoMetaTags: async (page = 1, limit = 20, search?: string) => {
        if (get().adminSeoMetaTags.length > 0 && page === 1 && !search) return;
        set({ isLoading: true, error: null });
        try {
            const response = await fetchAdminSeoMetaTags(page, limit, search);
            if (response.success) {
                set({
                    adminSeoMetaTags: response.data?.items || response.data?.metaTags || response.data || [],
                    seoMetaTagsPagination: response.data?.pagination || null,
                    isLoading: false
                });
            } else {
                set({ isLoading: false });
            }
        } catch (error: any) {
            set({ isLoading: false });
        }
    },
    fetchSeoMetaTagById: async (id: string | number) => {
        set({ isLoading: true, error: null });
        try {
            const response = await fetchAdminSeoMetaTagById(id);
            set({ isLoading: false });
            if (response.success) {
                return response.data || null;
            }
            return null;
        } catch (error: any) {
            set({ isLoading: false });
            return null;
        }
    },
    createSeoMetaTag: async (data: any) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await createAdminSeoMetaTag(data);
            if (response.success) {
                set({ isLoading: false, successMessage: 'SEO meta tag created successfully' });
                return { success: true, message: 'SEO meta tag created successfully', data: response.data };
            }
            throw new Error(response.message || 'Failed to create SEO meta tag');
        } catch (error: any) {
            const message = axios.isAxiosError(error) && error.response
                ? error.response.data?.message || 'An unexpected error occurred'
                : error instanceof Error ? error.message : 'An unexpected error occurred';
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },
    updateSeoMetaTag: async (id: string | number, data: any) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await updateAdminSeoMetaTag(id, data);
            if (response.success) {
                set({ isLoading: false, successMessage: 'SEO meta tag updated successfully' });
                return { success: true, message: 'SEO meta tag updated successfully', data: response.data };
            }
            throw new Error(response.message || 'Failed to update SEO meta tag');
        } catch (error: any) {
            const message = axios.isAxiosError(error) && error.response
                ? error.response.data?.message || 'An unexpected error occurred'
                : error instanceof Error ? error.message : 'An unexpected error occurred';
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },
    deleteSeoMetaTag: async (id: string | number) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await deleteAdminSeoMetaTag(id);
            if (response.success) {
                set({ isLoading: false, successMessage: 'SEO meta tag deleted successfully' });
                return { success: true, message: 'SEO meta tag deleted successfully' };
            }
            throw new Error(response.message || 'Failed to delete SEO meta tag');
        } catch (error: any) {
            const message = axios.isAxiosError(error) && error.response
                ? error.response.data?.message || 'An unexpected error occurred'
                : error instanceof Error ? error.message : 'An unexpected error occurred';
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    fetchLinkedinReviews: async (page = 1, limit = 10, search?: string, status?: string) => {
        set({ isLoading: true, error: null });
        try {
            const response = await fetchAdminLinkedinReviews(page, limit, search, status);
            if (response.success && response.data) {
                set({
                    adminLinkedinReviews: response.data.items || [],
                    linkedinReviewsPagination: response.data.pagination || null,
                    isLoading: false
                });
            } else {
                set({ isLoading: false });
            }
        } catch (error: any) {
            set({ isLoading: false, error: 'Failed to fetch LinkedIn reviews' });
        }
    },

    createLinkedinReviewItem: async (data: CreateLinkedinReviewData) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await createAdminLinkedinReview(data);
            if (response.success) {
                set({ isLoading: false, successMessage: 'LinkedIn review created successfully' });
                return { success: true, message: 'LinkedIn review created successfully' };
            }
            throw new Error(response.message || 'Failed to create LinkedIn review');
        } catch (error: any) {
            const message = axios.isAxiosError(error) && error.response
                ? error.response.data?.message || 'An unexpected error occurred'
                : error instanceof Error ? error.message : 'An unexpected error occurred';
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    updateLinkedinReviewItem: async (id: string, data: UpdateLinkedinReviewData) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await updateAdminLinkedinReview(id, data);
            if (response.success) {
                set({ isLoading: false, successMessage: 'LinkedIn review updated successfully' });
                return { success: true, message: 'LinkedIn review updated successfully' };
            }
            throw new Error(response.message || 'Failed to update LinkedIn review');
        } catch (error: any) {
            const message = axios.isAxiosError(error) && error.response
                ? error.response.data?.message || 'An unexpected error occurred'
                : error instanceof Error ? error.message : 'An unexpected error occurred';
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    deleteLinkedinReviewItem: async (id: string) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await deleteAdminLinkedinReview(id);
            if (response.success) {
                set({ isLoading: false, successMessage: 'LinkedIn review deleted successfully' });
                return { success: true, message: 'LinkedIn review deleted successfully' };
            }
            throw new Error(response.message || 'Failed to delete LinkedIn review');
        } catch (error: any) {
            const message = axios.isAxiosError(error) && error.response
                ? error.response.data?.message || 'An unexpected error occurred'
                : error instanceof Error ? error.message : 'An unexpected error occurred';
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    getLinkedinSyncUrl: async () => {
        try {
            const response = await fetchLinkedinSyncUrl();
            if (response.success && response.data?.authorizationUrl) {
                return response.data.authorizationUrl;
            }
            return null;
        } catch {
            return null;
        }
    },

    syncLinkedinReviews: async () => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            const response = await syncLinkedinOrgPosts();
            if (response.success) {
                set({ isLoading: false, successMessage: response.message || 'LinkedIn reviews synced successfully' });
                return { success: true, message: response.message || 'LinkedIn reviews synced successfully' };
            }
            throw new Error(response.message || 'Failed to sync LinkedIn reviews');
        } catch (error: any) {
            const message = axios.isAxiosError(error) && error.response
                ? error.response.data?.message || 'An unexpected error occurred'
                : error instanceof Error ? error.message : 'An unexpected error occurred';
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    publicBatches: [],
    fetchPublicBatches: async (limit: number = 100) => {
        try {
            const response = await fetchPublicUpcomingBatches(limit);
            if (response.success && response.data?.items) {
                set({ publicBatches: response.data.items });
                return response.data.items;
            }
            return [];
        } catch (error) {
            console.error("Failed to fetch public batches", error);
            return [];
        }
    },

    clearMessages: () => set({ error: null, successMessage: null })
}));
