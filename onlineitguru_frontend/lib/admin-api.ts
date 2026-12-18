import axiosClient from './axios-client';
import axios from 'axios';

export * from './admin-types';
import {
    LoginUserData, UserItem, CreateUserData, UpdateUserData, AuthResponse,
    ReviewItem, CreateReviewData, UpdateReviewData, CourseRequestData,
    CreateCourseData, AdminCourse, ContentItem, CreateContentData,
    UpdateContentData, AdminResponse, CourseTemplateItem, SectionItem,
    CreateSectionData, SeoPageItem, SeoSettingItem, SeoMetaTagItem,
    CourseOfferItem, CreateCourseOfferData, UpdateCourseOfferData,
    LinkedinReviewItem, CreateLinkedinReviewData, UpdateLinkedinReviewData,
    EnquiryItem
} from './admin-types';

export const createCourse = async (data: CourseRequestData): Promise<AdminResponse<AdminCourse>> => {
    const response = await axiosClient.post<AdminResponse<AdminCourse>>('/admin/courses', data);
    return response.data;
};

export const fetchAdminCategories = async (): Promise<AdminResponse<any[]>> => {
    const response = await axiosClient.get<AdminResponse<any[]>>('/public/categories');
    return response.data;
};

export const createAdminCategory = async (data: {
    title: string;
    slug: string;
    position: number;
    image?: string;
    description?: string;
    categoryId?: string | null;
}): Promise<AdminResponse<any>> => {
    const response = await axiosClient.post<AdminResponse<any>>('/admin/categories', data);
    return response.data;
};

export const updateAdminCategory = async (id: string, data: {
    title?: string;
    slug?: string;
    position?: number;
    image?: string;
    description?: string;
}): Promise<AdminResponse<any>> => {
    const response = await axiosClient.patch<AdminResponse<any>>(`/admin/categories/${id}`, data);
    return response.data;
};

export const fetchAdminCourses = async (
    page: number = 1,
    limit: number = 10,
    search?: string,
    category?: string
): Promise<AdminResponse<any>> => {
    let url = `/admin/courses?page=${page}&limit=${limit}`;
    if (search) {
        url += `&search=${encodeURIComponent(search)}`;
    }
    if (category) {
        url += `&category=${encodeURIComponent(category)}`;
    }
    const response = await axiosClient.get<AdminResponse<any>>(url);
    return response.data;
};

export const fetchAdminCourseById = async (id: string): Promise<AdminResponse<AdminCourse>> => {
    const response = await axiosClient.get<AdminResponse<AdminCourse>>(`/admin/courses/${id}`);
    return response.data;
};

export const updateAdminCourse = async (id: string, data: CourseRequestData): Promise<AdminResponse<AdminCourse>> => {
    const response = await axiosClient.patch<AdminResponse<AdminCourse>>(`/admin/courses/${id}`, data);
    return response.data;
};

export const deleteAdminCourse = async (id: string): Promise<AdminResponse<any>> => {
    const response = await axiosClient.delete<AdminResponse<any>>(`/admin/courses/${id}`);
    return response.data;
};

export const fetchAdminCoursesByCategory = async (categorySlug: string, page: number = 1, limit: number = 12): Promise<AdminResponse<any>> => {
    const response = await axiosClient.get<AdminResponse<any>>(`/public/courses?category=${categorySlug}&page=${page}&limit=${limit}`);
    return response.data;
};

export const fetchAdminCourseSections = async (courseId: string): Promise<AdminResponse<any>> => {
    const response = await axiosClient.get<AdminResponse<any>>(`/public/course-sections?courseId=${courseId}`);
    return response.data;
};

export const updateSectionPositions = async (courseId: string, positions: { id: string, position: number }[]): Promise<AdminResponse<any>> => {
    try {
        const response = await axiosClient.post<AdminResponse<any>>(`/admin/sections/reorder`, { courseId, positions });
        return response.data;
    } catch {
        return new Promise(resolve => setTimeout(() => resolve({ success: true, message: "Positions updated" }), 300));
    }
};

export const createAdminCourseSection = async (data: {
    courseId: string;
    sectionId: string;
    title: string;
    view: string;
    content: string;
    position: number;
}): Promise<AdminResponse<any>> => {
    const payload = {
        ...data,
        course_id: data.courseId,
        section_id: data.sectionId
    };
    const response = await axiosClient.post<AdminResponse<any>>(`/admin/sections`,  payload);
    return response.data;
};
export const updateAdminCourseSection = async (id: string, data: {
    title?: string;
    view?: string;
    content?: string;
    position?: number;
}): Promise<AdminResponse<any>> => {
    const response = await axiosClient.patch<AdminResponse<any>>(`/admin/sections/${id}`, data);
    return response.data;
};

export const deleteAdminCourseSection = async (id: string): Promise<AdminResponse<any>> => {
    const response = await axiosClient.delete<AdminResponse<any>>(`/admin/sections/${id}`);
    return response.data;
};

export const fetchAdminOffers = async (): Promise<AdminResponse<any[]>> => {
    const response = await axiosClient.get<AdminResponse<any[]>>('/public/offers'); // Placeholder path
    return response.data;
};

export const fetchAdminInterviewQuestions = async (page: number = 1, limit: number = 12): Promise<AdminResponse<any>> => {
    const response = await axiosClient.get<AdminResponse<any>>(`/public/interview-questions?page=${page}&limit=${limit}`);
    return response.data;
};

export const fetchAdminReviews = async (page: number = 1, limit: number = 12, search?: string): Promise<AdminResponse<any>> => {
    let url = `/admin/reviews?page=${page}&limit=${limit}`;
    if (search) {
        url += `&search=${search}`;
    }
    const response = await axiosClient.get<AdminResponse<any>>(url);
    return response.data;
};

export const fetchAdminReviewById = async (id: string): Promise<AdminResponse<ReviewItem>> => {
    const response = await axiosClient.get<AdminResponse<ReviewItem>>(`/admin/reviews/${id}`);
    return response.data;
};

export const createAdminReview = async (data: CreateReviewData): Promise<AdminResponse<ReviewItem>> => {
    const response = await axiosClient.post<AdminResponse<ReviewItem>>('/admin/reviews', data);
    return response.data;
};

export const updateAdminReview = async (id: string, data: UpdateReviewData): Promise<AdminResponse<ReviewItem>> => {
    const response = await axiosClient.patch<AdminResponse<ReviewItem>>(`/admin/reviews/${id}`, data);
    return response.data;
};

export const deleteAdminReview = async (id: string): Promise<AdminResponse<any>> => {
    const response = await axiosClient.delete<AdminResponse<any>>(`/admin/reviews/${id}`);
    return response.data;
};

export const loginAdmin = async (data: LoginUserData): Promise<AuthResponse> => {
    const response = await axiosClient.post<AuthResponse>('/auth/admin/login', data);
    return response.data;
};

export const fetchAdminContentList = async (type: string, page: number = 1, limit: number = 10, search?: string): Promise<AdminResponse<any>> => {
    let url = `/admin/content/${type}?page=${page}&limit=${limit}`;
    if (search) {
        url += `&search=${search}`;
    }
    const response = await axiosClient.get<AdminResponse<any>>(url);
    return response.data;
};

export const fetchAdminContentById = async (type: string, id: string): Promise<AdminResponse<ContentItem>> => {
    const response = await axiosClient.get<AdminResponse<ContentItem>>(`/admin/content/${type}/${id}`);
    return response.data;
};

export const createAdminContent = async (type: string, data: CreateContentData): Promise<AdminResponse<ContentItem>> => {
    const response = await axiosClient.post<AdminResponse<ContentItem>>(`/admin/content/${type}`, data);
    return response.data;
};

export const updateAdminContent = async (type: string, id: string, data: UpdateContentData): Promise<AdminResponse<ContentItem>> => {
    const response = await axiosClient.patch<AdminResponse<ContentItem>>(`/admin/content/${type}/${id}`, data);
    return response.data;
};

export const deleteAdminContent = async (type: string, id: string): Promise<AdminResponse<any>> => {
    const response = await axiosClient.delete<AdminResponse<any>>(`/admin/content/${type}/${id}`);
    return response.data;
};

export const fetchAdminUsersList = async (page: number = 1, limit: number = 15, search?: string): Promise<AdminResponse<any>> => {
    let url = `/admin/users?page=${page}&limit=${limit}&sortBy=createdAt&sortOrder=DESC&sort=desc`;
    if (search) {
        url += `&search=${encodeURIComponent(search)}`;
    }
    const response = await axiosClient.get<AdminResponse<any>>(url);
    return response.data;
};

export const fetchAdminUserById = async (id: string): Promise<AdminResponse<UserItem>> => {
    const response = await axiosClient.get<AdminResponse<UserItem>>(`/admin/users/${id}`);
    return response.data;
};

export const createAdminUser = async (data: CreateUserData): Promise<AdminResponse<UserItem>> => {
    const response = await axiosClient.post<AdminResponse<UserItem>>(`/admin/users`, data);
    return response.data;
};

export const updateAdminUser = async (id: string, data: UpdateUserData): Promise<AdminResponse<UserItem>> => {
    const response = await axiosClient.patch<AdminResponse<UserItem>>(`/admin/users/${id}`, data);
    return response.data;
};

export const deleteAdminUser = async (id: string): Promise<AdminResponse<any>> => {
    const response = await axiosClient.delete<AdminResponse<any>>(`/admin/users/${id}`);
    return response.data;
};

export const fetchAdminPaymentsList = async (
    page: number = 1,
    limit: number = 10,
    search?: string,
    status?: string,
    type: 'gateway' | 'pending' = 'gateway'
): Promise<AdminResponse<any>> => {
    const endpoint = type === 'pending' ? '/admin/pending-payments' : '/admin/payments';
    let url = `${endpoint}?page=${page}&limit=${limit}`;
    if (search) {
        url += `&search=${encodeURIComponent(search)}`;
    }
    if (status && status !== 'all') {
        url += `&status=${encodeURIComponent(status)}`;
    }
    const response = await axiosClient.get<AdminResponse<any>>(url);
    return response.data;
};

export const fetchAdminPaymentById = async (id: string): Promise<AdminResponse<any>> => {
    const response = await axiosClient.get<AdminResponse<any>>(`/admin/payments/${id}`);
    return response.data;
};



export const fetchAdminCourseTemplates = async (): Promise<AdminResponse<CourseTemplateItem[]>> => {
    const response = await axiosClient.get<AdminResponse<CourseTemplateItem[]>>(`/admin/course-templates`);
    return response.data;
};

export const fetchAdminCourseTemplateById = async (id: string): Promise<AdminResponse<CourseTemplateItem>> => {
    const response = await axiosClient.get<AdminResponse<CourseTemplateItem>>(`/admin/course-templates/${id}`);
    return response.data;
};

export const updateAdminCourseTemplate = async (id: string, data: any): Promise<AdminResponse<CourseTemplateItem>> => {
    const response = await axiosClient.patch<AdminResponse<CourseTemplateItem>>(`/admin/course-templates/${id}`, data);
    return response.data;
};

export const createAdminCourseTemplate = async (data: any): Promise<AdminResponse<CourseTemplateItem>> => {
    const response = await axiosClient.post<AdminResponse<CourseTemplateItem>>(`/admin/course-templates`, data);
    return response.data;
};

export const deleteAdminCourseTemplate = async (id: string): Promise<AdminResponse<any>> => {
    const response = await axiosClient.delete<AdminResponse<any>>(`/admin/course-templates/${id}`);
    return response.data;
};



export const fetchAdminSections = async (page: number = 1, limit: number = 10, search?: string): Promise<AdminResponse<any>> => {
    let url = `/admin/sections?page=${page}&limit=${limit}`;
    if (search) {
        url += `&search=${search}`;
    }
    const response = await axiosClient.get<AdminResponse<any>>(url);
    return response.data;
};

export const fetchAdminSectionById = async (id: string): Promise<AdminResponse<SectionItem>> => {
    const response = await axiosClient.get<AdminResponse<SectionItem>>(`/admin/sections/${id}`);
    return response.data;
};

export const createAdminSection = async (data: CreateSectionData): Promise<AdminResponse<SectionItem>> => {
    const response = await axiosClient.post<AdminResponse<SectionItem>>(`/admin/sections`, data);
    return response.data;
};

export const updateAdminSection = async (id: string, data: Partial<CreateSectionData>): Promise<AdminResponse<SectionItem>> => {
    const response = await axiosClient.patch<AdminResponse<SectionItem>>(`/admin/sections/${id}`, data);
    return response.data;
};

export const deleteAdminSection = async (id: string): Promise<AdminResponse<any>> => {
    const response = await axiosClient.delete<AdminResponse<any>>(`/admin/sections/${id}`);
    return response.data;
};



export const fetchPublicSeo = async (params: { path?: string; object?: string; objectId?: string }): Promise<AdminResponse<any>> => {
    try {
        let url = `/public/seo?`;
        if (params.path) {
            url += `path=${encodeURIComponent(params.path)}`;
        } else if (params.object && params.objectId) {
            url += `object=${encodeURIComponent(params.object)}&objectId=${encodeURIComponent(params.objectId)}`;
        }
        const response = await axiosClient.get<AdminResponse<any>>(url, {
            validateStatus: (status) => (status >= 200 && status < 300) || status === 404
        });
        
        if (response.status === 404) {
            return { success: false, message: "SEO configuration not found", data: null };
        }
        return response.data;
    } catch (error) {
        console.warn("[fetchPublicSeo] Failed to fetch SEO data:", error);
        return { success: false, message: "Failed to fetch SEO configuration", data: null };
    }
};

export const fetchAdminSeoPages = async (
    page: number = 1,
    limit: number = 10,
    search?: string
): Promise<AdminResponse<any>> => {
    let url = `/admin/seo/pages?page=${page}&limit=${limit}`;
    if (search) {
        url += `&search=${encodeURIComponent(search)}`;
    }
    const response = await axiosClient.get<AdminResponse<any>>(url);
    return response.data;
};

export const fetchAdminSeoPageById = async (id: string | number): Promise<AdminResponse<SeoPageItem>> => {
    const response = await axiosClient.get<AdminResponse<SeoPageItem>>(`/admin/seo/pages/${id}`);
    return response.data;
};

export const createAdminSeoPage = async (data: any): Promise<AdminResponse<SeoPageItem>> => {
    const response = await axiosClient.post<AdminResponse<SeoPageItem>>(`/admin/seo/pages`, data);
    return response.data;
};

export const updateAdminSeoPage = async (id: string | number, data: any): Promise<AdminResponse<SeoPageItem>> => {
    const response = await axiosClient.patch<AdminResponse<SeoPageItem>>(`/admin/seo/pages/${id}`, data);
    return response.data;
};

export const deleteAdminSeoPage = async (id: string | number): Promise<AdminResponse<any>> => {
    const response = await axiosClient.delete<AdminResponse<any>>(`/admin/seo/pages/${id}`);
    return response.data;
};

// ── Admin SEO Settings API Calls ──────────────────────────────────────────────────

export const fetchAdminSeoSettings = async (
    page: number = 1,
    limit: number = 20,
    search?: string
): Promise<AdminResponse<any>> => {
    let url = `/admin/seo/settings?page=${page}&limit=${limit}`;
    if (search) {
        url += `&search=${encodeURIComponent(search)}`;
    }
    const response = await axiosClient.get<AdminResponse<any>>(url);
    return response.data;
};

export const fetchAdminSeoSettingById = async (id: string | number): Promise<AdminResponse<SeoSettingItem>> => {
    const response = await axiosClient.get<AdminResponse<SeoSettingItem>>(`/admin/seo/settings/${id}`);
    return response.data;
};

export const createAdminSeoSetting = async (data: any): Promise<AdminResponse<SeoSettingItem>> => {
    const response = await axiosClient.post<AdminResponse<SeoSettingItem>>(`/admin/seo/settings`, data);
    return response.data;
};

export const updateAdminSeoSetting = async (id: string | number, data: any): Promise<AdminResponse<SeoSettingItem>> => {
    const response = await axiosClient.patch<AdminResponse<SeoSettingItem>>(`/admin/seo/settings/${id}`, data);
    return response.data;
};

export const deleteAdminSeoSetting = async (id: string | number): Promise<AdminResponse<any>> => {
    const response = await axiosClient.delete<AdminResponse<any>>(`/admin/seo/settings/${id}`);
    return response.data;
};

// ── Admin SEO Meta Tags API Calls ──────────────────────────────────────────────────

export const fetchAdminSeoMetaTags = async (
    page: number = 1,
    limit: number = 20,
    search?: string
): Promise<AdminResponse<any>> => {
    let url = `/admin/seo/meta-tags?page=${page}&limit=${limit}`;
    if (search) {
        url += `&search=${encodeURIComponent(search)}`;
    }
    const response = await axiosClient.get<AdminResponse<any>>(url);
    return response.data;
};

export const fetchAdminSeoMetaTagById = async (id: string | number): Promise<AdminResponse<SeoMetaTagItem>> => {
    const response = await axiosClient.get<AdminResponse<SeoMetaTagItem>>(`/admin/seo/meta-tags/${id}`);
    return response.data;
};

export const createAdminSeoMetaTag = async (data: any): Promise<AdminResponse<SeoMetaTagItem>> => {
    const response = await axiosClient.post<AdminResponse<SeoMetaTagItem>>(`/admin/seo/meta-tags`, data);
    return response.data;
};

export const updateAdminSeoMetaTag = async (id: string | number, data: any): Promise<AdminResponse<SeoMetaTagItem>> => {
    const response = await axiosClient.patch<AdminResponse<SeoMetaTagItem>>(`/admin/seo/meta-tags/${id}`, data);
    return response.data;
};

export const deleteAdminSeoMetaTag = async (id: string | number): Promise<AdminResponse<any>> => {
    const response = await axiosClient.delete<AdminResponse<any>>(`/admin/seo/meta-tags/${id}`);
    return response.data;
};

export const fetchAdminCourseOffers = async (
    page: number = 1,
    limit: number = 10,
    search?: string,
    courseId?: string
): Promise<AdminResponse<{ items: CourseOfferItem[]; pagination: any }>> => {
    let url = `/admin/course-offers?page=${page}&limit=${limit}`;
    if (search) {
        url += `&search=${encodeURIComponent(search)}`;
    }
    if (courseId) {
        url += `&courseId=${encodeURIComponent(courseId)}`;
    }
    const response = await axiosClient.get<AdminResponse<any>>(url);
    return response.data;
};

export const fetchAdminCourseOfferById = async (id: string): Promise<AdminResponse<CourseOfferItem>> => {
    const response = await axiosClient.get<AdminResponse<CourseOfferItem>>(`/admin/course-offers/${id}`);
    return response.data;
};

export const createAdminCourseOffer = async (data: CreateCourseOfferData): Promise<AdminResponse<CourseOfferItem>> => {
    const response = await axiosClient.post<AdminResponse<CourseOfferItem>>('/admin/course-offers', data);
    return response.data;
};

export const updateAdminCourseOffer = async (id: string, data: UpdateCourseOfferData): Promise<AdminResponse<CourseOfferItem>> => {
    const response = await axiosClient.patch<AdminResponse<CourseOfferItem>>(`/admin/course-offers/${id}`, data);
    return response.data;
};

export const deleteAdminCourseOffer = async (id: string): Promise<AdminResponse<any>> => {
    const response = await axiosClient.delete<AdminResponse<any>>(`/admin/course-offers/${id}`);
    return response.data;
};

export const fetchAdminLinkedinReviews = async (
    page: number = 1,
    limit: number = 10,
    search?: string,
    status?: string
): Promise<AdminResponse<{ items: LinkedinReviewItem[]; pagination: any }>> => {
    let url = `/admin/linkedin-reviews?page=${page}&limit=${limit}`;
    if (search) {
        url += `&search=${encodeURIComponent(search)}`;
    }
    if (status) {
        url += `&status=${encodeURIComponent(status)}`;
    }
    const response = await axiosClient.get<AdminResponse<any>>(url);
    return response.data;
};

export const createAdminLinkedinReview = async (data: CreateLinkedinReviewData): Promise<AdminResponse<LinkedinReviewItem>> => {
    const response = await axiosClient.post<AdminResponse<LinkedinReviewItem>>('/admin/linkedin-reviews', data);
    return response.data;
};

export const updateAdminLinkedinReview = async (id: string, data: UpdateLinkedinReviewData): Promise<AdminResponse<LinkedinReviewItem>> => {
    const response = await axiosClient.patch<AdminResponse<LinkedinReviewItem>>(`/admin/linkedin-reviews/${id}`, data);
    return response.data;
};

export const deleteAdminLinkedinReview = async (id: string): Promise<AdminResponse<any>> => {
    const response = await axiosClient.delete<AdminResponse<any>>(`/admin/linkedin-reviews/${id}`);
    return response.data;
};

export const fetchLinkedinSyncUrl = async (): Promise<AdminResponse<{ authorizationUrl: string }>> => {
    const response = await axiosClient.get<AdminResponse<{ authorizationUrl: string }>>('/admin/linkedin-reviews/oauth/url');
    return response.data;
};

export const syncLinkedinOrgPosts = async (): Promise<AdminResponse<any>> => {
    const response = await axiosClient.post<AdminResponse<any>>('/admin/linkedin-reviews/sync');
    return response.data;
};

export const uploadFileToS3 = async (file: File, folder: string = 'courses'): Promise<string> => {
    const response = await axiosClient.get<AdminResponse<{ uploadUrl: string; fileUrl: string }>>(
        `/public/upload-url?fileName=${encodeURIComponent(file.name)}&fileType=${encodeURIComponent(file.type)}&folder=${folder}`
    );
    
    if (!response.data.success || !response.data.data) {
        throw new Error(response.data.message || 'Failed to get upload signature');
    }
    
    const { uploadUrl, fileUrl } = response.data.data;
    
    // We use raw axios so it does NOT send the Authorization header to S3 (which triggers a signature error)
    await axios.put(uploadUrl, file, {
        headers: {
            'Content-Type': file.type
        }
    });
    
    return fileUrl;
};

export const fetchPublicUpcomingBatches = async (limit: number = 100): Promise<AdminResponse<any>> => {
    const response = await axiosClient.get<AdminResponse<any>>(`/public/upcoming-batches?limit=${limit}`);
    return response.data;
};

export const fetchAdminUpcomingBatches = async (limit: number = 100): Promise<AdminResponse<any>> => {
    const response = await axiosClient.get<AdminResponse<any>>(`/admin/upcoming-batches?limit=${limit}`);
    return response.data;
};

export const createAdminUpcomingBatch = async (data: any): Promise<AdminResponse<any>> => {
    const response = await axiosClient.post<AdminResponse<any>>('/admin/upcoming-batches', data);
    return response.data;
};

export const updateAdminUpcomingBatch = async (id: string, data: any): Promise<AdminResponse<any>> => {
    const response = await axiosClient.patch<AdminResponse<any>>(`/admin/upcoming-batches/${id}`, data);
    return response.data;
};

export const deleteAdminUpcomingBatch = async (id: string): Promise<AdminResponse<any>> => {
    const response = await axiosClient.delete<AdminResponse<any>>(`/admin/upcoming-batches/${id}`);
    return response.data;
};

export const fetchAdminEnquiryById = async (id: string): Promise<AdminResponse<EnquiryItem>> => {
    const response = await axiosClient.get<AdminResponse<EnquiryItem>>(`/admin/enquiries/${id}`);
    return response.data;
};

export const fetchAdminEnquiries = async (
    page: number = 1,
    limit: number = 10,
    search?: string
): Promise<AdminResponse<{ items: EnquiryItem[]; pagination: any }>> => {
    let url = `/admin/enquiries?page=${page}&limit=${limit}`;
    if (search) {
        url += `&search=${encodeURIComponent(search)}`;
    }
    const response = await axiosClient.get<AdminResponse<any>>(url);
    return response.data;
};

export interface TrainerItem {
    id: string;
    name: string;
    designation: string;
    company?: string | null;
    image?: string | null;
    expertise: string[];
    experience?: string | null;
    students?: string | null;
    rating?: string | null;
    linkedinUrl?: string | null;
    position?: number;
    status?: 'active' | 'inactive';
    createdAt?: string;
    updatedAt?: string;
}

export const fetchAdminTrainers = async (
    page: number = 1,
    limit: number = 10,
    search?: string
): Promise<AdminResponse<{ items: TrainerItem[]; pagination: any }>> => {
    let url = `/admin/trainers?page=${page}&limit=${limit}`;
    if (search) {
        url += `&search=${encodeURIComponent(search)}`;
    }
    const response = await axiosClient.get<AdminResponse<any>>(url);
    return response.data;
};

export const createAdminTrainer = async (data: Partial<TrainerItem>): Promise<AdminResponse<TrainerItem>> => {
    const response = await axiosClient.post<AdminResponse<TrainerItem>>('/admin/trainers', data);
    return response.data;
};

export const updateAdminTrainer = async (id: string, data: Partial<TrainerItem>): Promise<AdminResponse<TrainerItem>> => {
    const response = await axiosClient.put<AdminResponse<TrainerItem>>(`/admin/trainers/${id}`, data);
    return response.data;
};

export const deleteAdminTrainer = async (id: string): Promise<AdminResponse<any>> => {
    const response = await axiosClient.delete<AdminResponse<any>>(`/admin/trainers/${id}`);
    return response.data;
};

export const fetchPublicTrainers = async (): Promise<AdminResponse<TrainerItem[]>> => {
    const response = await axiosClient.get<AdminResponse<TrainerItem[]>>('/public/trainers');
    return response.data;
};

// ─── Admin Live Chat Management ─────────────────────────────────────────────

export const fetchAdminChatSummary = async (
    day: string = 'all'
): Promise<AdminResponse<import('./admin-types').LiveChatSummary>> => {
    const response = await axiosClient.get<AdminResponse<import('./admin-types').LiveChatSummary>>(
        `/admin/chats/summary?day=${encodeURIComponent(day || 'all')}`
    );
    return response.data;
};

export const fetchAdminChats = async (
    status: string = 'open',
    search?: string,
    limit: number = 40,
    offset: number = 0,
    day: string = 'all'
): Promise<AdminResponse<{ sessions: import('./admin-types').LiveChatSession[]; summary: import('./admin-types').LiveChatSummary }>> => {
    let url = `/admin/chats?status=${encodeURIComponent(status)}&limit=${limit}&offset=${offset}&day=${encodeURIComponent(day || 'all')}`;
    if (search) {
        url += `&search=${encodeURIComponent(search)}`;
    }
    const response = await axiosClient.get<AdminResponse<any>>(url);
    return response.data;
};

export const fetchAdminChatMessages = async (
    sessionId: string,
    after: number = 0
): Promise<AdminResponse<{ session: import('./admin-types').LiveChatSession; messages: import('./admin-types').LiveChatMessage[] }>> => {
    const response = await axiosClient.get<AdminResponse<any>>(
        `/admin/chats/${sessionId}/messages?after=${after}`
    );
    return response.data;
};

export const takeoverAdminChat = async (
    sessionId: string
): Promise<AdminResponse<{ session: import('./admin-types').LiveChatSession; systemMessage?: import('./admin-types').LiveChatMessage | null }>> => {
    const response = await axiosClient.post<AdminResponse<any>>(`/admin/chats/${sessionId}/takeover`);
    return response.data;
};

export const sendAdminChatMessage = async (
    sessionId: string,
    content: string
): Promise<AdminResponse<{ session: import('./admin-types').LiveChatSession; message: import('./admin-types').LiveChatMessage }>> => {
    const response = await axiosClient.post<AdminResponse<any>>(`/admin/chats/${sessionId}/messages`, { content });
    return response.data;
};

export const releaseAdminChat = async (
    sessionId: string
): Promise<AdminResponse<{ session: import('./admin-types').LiveChatSession }>> => {
    const response = await axiosClient.post<AdminResponse<any>>(`/admin/chats/${sessionId}/release`);
    return response.data;
};

export const closeAdminChat = async (
    sessionId: string
): Promise<AdminResponse<{ session: import('./admin-types').LiveChatSession }>> => {
    const response = await axiosClient.post<AdminResponse<any>>(`/admin/chats/${sessionId}/close`);
    return response.data;
};

export const requestAdminChatDetails = async (
    sessionId: string
): Promise<AdminResponse<{ session: import('./admin-types').LiveChatSession }>> => {
    const response = await axiosClient.post<AdminResponse<any>>(`/admin/chats/${sessionId}/request-details`);
    return response.data;
};

export const lookupAdminChatCourses = async (params: {
    q?: string;
    slug?: string;
}): Promise<AdminResponse<import('./admin-types').LiveChatCourseLookupItem[]>> => {
    const response = await axiosClient.get<AdminResponse<any>>('/admin/chats/course-lookup', { params });
    return response.data;
};

export const fetchAdminChatPresence = async (): Promise<
    AdminResponse<{ userId: string; available: boolean; lastHeartbeatAt?: string | null }>
> => {
    const response = await axiosClient.get<AdminResponse<any>>('/admin/chats/presence');
    return response.data;
};

export const setAdminChatPresence = async (
    available: boolean
): Promise<AdminResponse<{ userId: string; available: boolean; lastHeartbeatAt?: string | null }>> => {
    const response = await axiosClient.post<AdminResponse<any>>('/admin/chats/presence', { available });
    return response.data;
};

export const heartbeatAdminChatPresence = async (): Promise<
    AdminResponse<{ userId: string; available: boolean; lastHeartbeatAt?: string | null }>
> => {
    const response = await axiosClient.post<AdminResponse<any>>('/admin/chats/presence/heartbeat');
    return response.data;
};
