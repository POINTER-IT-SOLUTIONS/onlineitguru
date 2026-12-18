export interface LoginUserData {
    email: string;
    password?: string;
}

export interface UserItem {
    id: string;
    name: string;
    firstName?: string;
    lastName?: string;
    email: string;
    phone?: string;
    avatar?: string | null;
    status: string;
    roles: string[];
    role?: string;
    createdAt: string;
    updatedAt: string;
}

export interface CreateUserData {
    name: string;
    firstName?: string;
    lastName?: string;
    email: string;
    password?: string;
    phone?: string;
    avatar?: string;
    status?: string;
    role?: string;
}

export interface UpdateUserData extends Partial<CreateUserData> { }

export interface AuthResponse {
    success: boolean;
    message?: string;
    data?: {
        token: string;
        user: UserItem;
    };
}

export interface ReviewItem {
    id: string;
    courseId: string;
    courseTitle?: string | null;
    courseSlug?: string | null;
    userId: string;
    userName?: string | null;
    rating: number;
    review: string;
    status?: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface CreateReviewData {
    courseId: string;
    userId: string;
    userName?: string;
    rating: number;
    review: string;
    status?: string;
}

export interface UpdateReviewData extends Partial<CreateReviewData> { }

export interface CourseRequestData {
    type: string;
    title: string;
    subTitle: string;
    slug: string;
    extraUrlTitle?: string;
    extraUrls?: string;
    categoryId: string;
    courseTemplateId?: string;
    course_template_id?: string;
    courseOverview?: string;
    duration?: string;
    assignments?: number;
    liveProjects?: string;
    downloadableResources?: number;
    selfPacedPrice?: string | number;
    liveOnlinePrice?: string | number;
    youtubeDemoUrl?: string;
    demoVideo?: string;
    previewImage?: string;
    syllabus?: string;
    rating?: number;
    totalReviews?: number;
    totalLearners?: number;
    selectedCourses?: string[];
    status?: string;
    courseSections?: any[];
}

export interface CreateCourseData extends CourseRequestData { }

export interface AdminCourse {
    id: string;
    title: string;
    slug: string;
    status: string;
    subtitle: string;
    subTitle: string;
    description: string;
    courseOverview: string;
    previewImage: string;
    demoVideo: string;
    categoryId: string;
    category?: {
        id: string;
        title: string;
        slug: string;
    };
    courseTemplateId: string;
    course_template_id?: string;
    duration: string;
    liveProjects: string;
    trainingFormat?: string | null;
    price: string | number;
    selfPacedPrice: string | number;
    livePrice: string | number;
    liveOnlinePrice: string | number;
    rating: number;
    totalLearners: number;
    resources: number;
    downloadableResources: number;
    assignments: number;
    syllabus: string;
    totalReviews: number;
    extraUrls: string;
    extraUrlTitle: string;
    youtubeDemo: string;
    youtubeDemoUrl: string;
    courseType: string;
    type: string;
    selectedCourses?: string[];
    courseSections?: any[];
    createdAt: string;
    updatedAt: string;
}

export interface ContentItem {
    id: string;
    type: string;
    title: string;
    slug: string;
    featureImage?: string;
    categoryId?: string;
    category?: { id: string | number; title: string; slug?: string };
    keywords?: string;
    content: string;
    publishedAt?: string;
    createdAt: string;
    updatedAt: string;
}

export interface CreateContentData {
    title: string;
    slug: string;
    featureImage?: string;
    categoryId?: string;
    keywords?: string;
    content: string;
    publishedAt?: string;
}

export interface UpdateContentData extends Partial<CreateContentData> { }

export interface AdminResponse<T> {
    success: boolean;
    message?: string;
    data?: T;
}

export interface CourseTemplateItem {
    id: string;
    title: string;
    data: {
        courseDetails?: {
            category_id?: string | null;
            description?: string | null;
            duration?: string | null;
            live_projects?: string | null;
            training_format?: string | null;
            price?: string | null;
        };
        courseSections?: Array<{
            course_id: string;
            title: string;
            position: number;
            content: string;
            section: {
                id: string;
                title: string;
                code: string;
                views?: string | null;
                form?: any;
                description?: string | null;
                type?: string | null;
                content?: string | null;
                section_id?: string | null;
                fields?: string | null;
                created_by?: string;
                updated_by?: string | null;
                deleted_at?: string | null;
                created_at?: string;
                updated_at?: string;
                section?: any;
            };
            view: string;
        }>;
    };
    rawData?: string;
    createdAt: string;
    updatedAt: string;
}

export interface SectionItem {
    id: string;
    title: string;
    code: string;
    views: string | null;
    form?: any;
    description?: string | null;
    type?: string | null;
    content?: string | null;
    section_id?: string | null;
    fields?: string | null;
    created_by?: string;
    updated_by?: string | null;
    deleted_at?: string | null;
    created_at: string;
    updated_at: string;
}

export interface CreateSectionData {
    title: string;
    code: string;
    views: string;
    form?: any;
    description?: string | null;
    type?: string | null;
    content?: string | null;
    sectionId?: string | null;
    fields: string;
}

export interface SeoPageItem {
    id: number;
    path: string;
    object: string;
    objectId: string;
    robotIndex: string;
    robotFollow: string;
    canonicalUrl: string;
    title: string;
    description: string;
    changeFrequency: string;
    priority: number;
    schema?: string | null;
    focusKeyword?: string | null;
    tagsHtml?: string | null;
    metaTags?: Array<{
        seoMetaTagId: number;
        content: string;
    }>;
    linkTags?: Array<any>;
    images?: Array<any>;
    createdAt?: string;
    updatedAt?: string;
}

export interface SeoSettingItem {
    id: number;
    site_title: string;
    robot_index: string;
    robot_index_follow?: string | null;
    robot_follow: string;
    twitter_username?: string | null;
    [key: string]: any;
}

export interface SeoMetaTagItem {
    id: number;
    name: string;
    inputType: string;
    inputLabel: string;
    inputPlaceholder?: string | null;
    inputInfo?: string | null;
    visibility: string;
    property?: string | null;
    status?: string | null;
    group?: string | null;
    defaultValue?: string | null;
}

export interface CourseOfferItem {
    id: string;
    courseId?: string | null;
    courseTitle?: string | null;
    courseSlug?: string | null;
    fromDate: string;
    toDate: string;
    price: string;
    livePrice?: string | null;
    message: string;
    createdAt: string;
    updatedAt: string;
}

export interface CreateCourseOfferData {
    courseId?: string | null;
    fromDate: string;
    toDate: string;
    price: number;
    livePrice?: number | null;
    message?: string;
}

export interface UpdateCourseOfferData extends Partial<CreateCourseOfferData> { }

export interface LinkedinReviewItem {
    id: string;
    reviewerName: string;
    reviewerHeadline?: string;
    reviewerProfileUrl?: string;
    reviewerAvatarUrl?: string;
    reviewText: string;
    rating?: number;
    reviewUrl?: string;
    postedAt?: string;
    source: string;
    status: 'active' | 'draft' | 'inactive';
    isFeatured: boolean;
    position: number;
    rawData?: any;
    createdAt: string;
    updatedAt: string;
}

export interface CreateLinkedinReviewData {
    reviewerName: string;
    reviewerHeadline?: string;
    reviewerProfileUrl?: string;
    reviewerAvatarUrl?: string;
    reviewText: string;
    rating?: number;
    reviewUrl?: string;
    postedAt?: string;
    source?: string;
    status?: 'active' | 'draft' | 'inactive';
    isFeatured?: boolean;
    position?: number;
    rawData?: any;
}

export interface UpdateLinkedinReviewData extends Partial<CreateLinkedinReviewData> { }

export interface EnquiryItem {
    id: string;
    name: string;
    email: string;
    phone: string;
    companyName?: string;
    course?: string;
    selfPaced?: boolean;
    livePrice?: number;
    selfPacedPrice?: number;
    message?: string;
    country?: string;
    countryCode?: string;
    source?: string;
    customValues?: {
        message?: string;
        country?: string;
        countryCode?: string;
        course?: string;
        selfPaced?: boolean;
        livePrice?: number;
        selfPacedPrice?: number;
        source?: string;
        [key: string]: any;
    };
    createdAt: string;
    updatedAt: string;
}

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

export type LiveChatStatus = 'ai_active' | 'waiting_for_agent' | 'human_active' | 'closed';

export interface LiveChatSession {
    id: string;
    visitorSessionId: string;
    visitorName?: string | null;
    visitorEmail?: string | null;
    visitorPhone?: string | null;
    pagePath?: string | null;
    courseSlug?: string | null;
    courseTitle?: string | null;
    status: LiveChatStatus;
    assignedAdminId?: string | null;
    assignedAdminName?: string | null;
    unreadForAdmin: number;
    idleNudgeSentAt?: string | null;
    detailsRequestedAt?: string | null;
    lastMessagePreview?: string | null;
    lastMessageAt: string;
    createdAt: string;
    updatedAt: string;
}

export interface LiveChatMessage {
    id: number;
    sessionId: string;
    senderType: 'visitor' | 'ai' | 'agent' | 'system';
    senderId?: string | null;
    senderName?: string | null;
    content: string;
    createdAt: string;
}

export interface LiveChatSummary {
    totalUnread: number;
    openCount: number;
    aiActiveCount: number;
    waitingCount: number;
    humanActiveCount: number;
    closedCount?: number;
    day?: string;
    dayTotalUsers?: number;
    dayTotalSessions?: number;
    latestActivityAt: string | null;
    latestSession: {
        id: string;
        visitorName?: string | null;
        courseTitle?: string | null;
        lastMessagePreview?: string | null;
        lastMessageAt: string;
    } | null;
}

export interface LiveChatCourseBatch {
    id: string;
    name: string;
    startDate?: string | null;
    endDate?: string | null;
    timing?: string | null;
    timezone?: string | null;
    description?: string | null;
}

export interface LiveChatCourseLookupItem {
    id: string;
    title: string;
    slug: string;
    subtitle?: string | null;
    categoryTitle?: string | null;
    duration?: string | null;
    liveProjects?: string | null;
    trainingFormat?: string | null;
    price?: number | null;
    priceOffer?: number | null;
    priceDiscountPct?: number | null;
    livePrice?: number | null;
    livePriceOffer?: number | null;
    liveDiscountPct?: number | null;
    rating?: number | null;
    totalLearners?: number | null;
    resources?: string | null;
    assignments?: string | null;
    courseType?: string | null;
    modules: string[];
    upcomingBatches: LiveChatCourseBatch[];
}
