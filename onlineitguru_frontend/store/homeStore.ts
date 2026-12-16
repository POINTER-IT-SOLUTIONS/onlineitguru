import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import axiosClient from '@/lib/axios-client';
import { getExploredJourney } from '@/lib/page-tracker';
import { LinkedinReviewItem } from '@/lib/admin-api';
import { submitCourseReview, SubmitReviewData } from '@/lib/auth-api';
import {
  InitiatePaymentData,
  CompleteProfileData,
  UserEnrollment,
  initiateIciciPayment,
  getPaymentStatus,
  checkIciciStatusManually,
  completePaidUserProfile,
  fetchMyEnrollments,
  fetchMyProfile
} from '@/lib/payment-api';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface HeroStat {
  icon: any;
  value: string;
  label: string;
}

export interface HeroData {
  badge: string;
  headline: string;
  subtext: string;
  primaryCTA: { label: string; href: string };
  secondaryCTA: { label: string };
  stats: HeroStat[];
}


export interface Feature {
  icon: any;
  title: string;
  description: string;
  gradient: string;
}
export interface Blog {
  id: string;
  title: string;
  slug: string;
  featureImage: string | null;
  publishedAt: string;
  type: string;
  categoryId?: string | null;
  category?: { id: string | number; title: string; slug?: string } | string | null;
  keywords?: string | null;
  content?: string;
}

interface ApiCourse {
  id: string;
  title: string;
  slug: string;
  status?: string;
  subtitle: string;
  price: string;
  livePrice: string;
  rating: number;
  totalLearners: number;
  totalReviews: number;
  duration: string | null;
  previewImage: string | null;
  courseCount: number;
  category: { id: string; title: string; slug: string };
  assignments?: number;
  liveProjects?: string | number;
  reviews?: any[];
}
export interface Course {
  id: string;
  title: string;
  slug: string;
  status?: string;
  category: string;
  categorySlug?: string;
  categoryId?: string;
  instructor: string;
  rating: number;
  students: number;
  duration: string;
  price: string;
  originalPrice: string;
  image: string | null;
  badge: string | null;
  courseCount?: number;
  totalReviews?: number;
  assignments?: number;
  liveProjects?: string | number;
}
interface ApiBlog {
  id: string;
  title: string;
  slug: string;
  featureImage: string | null;
  publishedAt: string;
  type: string;
  categoryId?: string | null;
  category_id?: string | null;
  category?: any;
  keywords?: string | null;
  content?: string;
}
export interface InterviewQuestion {
  id: string;
  title: string;
  slug: string;
  featureImage: string | null;
  publishedAt: string;
  type?: string;
  categoryId?: string | null;
  category?: { id: string | number; title: string; slug?: string } | string | null;
  keywords?: string | null;
  content?: string;
}
export interface Tutorial {
  id: string;
  title: string;
  slug: string;
  featureImage: string | null;
  publishedAt: string;
  type: string;
  categoryId?: string | null;
  category?: { id: string | number; title: string; slug?: string } | string | null;
  keywords?: string | null;
  content?: string;
}
export interface PublicPage {
  id: string | number;
  title: string;
  slug: string;
  content: string;
  status?: string;
  publishedAt?: string;
}
export interface Trainer {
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
  status?: string;
}
export interface Category {
  id: string;
  title: string;
  slug: string;
  description: string;
  image: string;        // fa icon class from API
  position: number;
}
export interface ResourcePage<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
export interface CoursesPage extends ResourcePage<Course> { }
export interface CourseSection {
  id: string;
  title: string;
  sectionId: string;
  courseId: string;
  position: number;
  content: string; // JSON string
  view: string;
  section: {
    id: string;
    title: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface CourseDetail {
  id: string;
  title: string;
  slug: string;
  status: string;
  subtitle: string;
  description: string;
  price: string;
  livePrice: string;
  rating: number;
  totalLearners: number;
  totalReviews: number;
  duration: string | null;
  liveProjects: string;
  resources: number;
  assignments: number;
  sectionCount: number;
  previewImage: string | null;
  youtubeDemo: string | null;
  category: { id: string; title: string; slug: string };
  reviews?: any[];
  sections?: CourseSection[];
  offers?: any[];
}

export interface EnquiryData {
  name: string;
  email: string;
  country: string;
  countryCode: string;
  phone: string;
  companyName?: string;
  message?: string;
  source: string;
  course?: string;
  selfPaced?: boolean;
  livePrice?: number;
  selfPacedPrice?: number;
  customValues?: Record<string, any>;
}

const categoryImageMap: Record<string, string> = {
  'Cloud Computing': 'https://images.unsplash.com/photo-1667372393119-3d4c48d07fc9?w=800&q=80',
  'AI': 'https://images.unsplash.com/photo-1677442135703-1787eea5ce01?w=800&q=80',
  'Data Science': 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&q=80',
  'Software Testing Tools': 'https://images.unsplash.com/photo-1516116216624-53e697fedbea?w=800&q=80',
  'Programming and Frameworks': 'https://images.unsplash.com/photo-1593720213428-28a5b9e94613?w=800&q=80',
  'Big Data': 'https://images.unsplash.com/photo-1526379095098-d400fd0bf935?w=800&q=80',
};

const DEFAULT_IMAGE = 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=800&q=80';
const blogImageMap: Record<string, string> = {
  'blog': 'https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?w=800&q=80',
  'tutorial': 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&q=80',
  'interview_question': 'https://images.unsplash.com/photo-1573497620053-ea5300f94f21?w=800&q=80',
};
const BASE_IMAGE_URL = 'http://13.233.34.177:3000/';

const getImageUrl = (url: string | null, fallback: string): string => {
  if (!url) return fallback;
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  return `${BASE_IMAGE_URL}${url}`;
};

function mapCourse(c: ApiCourse): Course {
  const storeStats = useHomeStore ? useHomeStore.getState().courseReviewStats : {};
  const stats = storeStats[c.id] || (c.slug ? storeStats[c.slug] : null) || (c.title ? storeStats[c.title.toLowerCase().trim()] : null);
  const realReviewsCount = (stats && stats.totalReviews > 0)
    ? stats.totalReviews
    : (c.reviews?.length || 0);
  const realRating = (stats && stats.avgRating > 0) ? Number(stats.avgRating.toFixed(1)) : c.rating;

  return {
    id: c.id,
    title: c.title,
    slug: c.slug,
    status: c.status,
    category: c.category ? c.category.title : 'Uncategorized',
    categorySlug: c.category ? c.category.slug : 'uncategorized',
    categoryId: c.category ? c.category.id : 'uncategorized',
    instructor: 'ITGuru Expert',
    rating: realRating,
    students: c.totalLearners,
    totalReviews: realReviewsCount,
    courseCount: c.courseCount,
    duration: c.duration ? `${c.duration} hrs` : 'Self-paced',
    price: Number(c.price).toLocaleString('en-IN'),
    originalPrice: Number(c.livePrice).toLocaleString('en-IN'),
    image: getImageUrl(c.previewImage, categoryImageMap[c.category ? c.category.title : ''] ?? DEFAULT_IMAGE),
    badge: null,
    assignments: c.assignments ?? 0,
    liveProjects: c.liveProjects ?? 0,
  };
}
function mapBlog(b: ApiBlog): Blog {
  return {
    id: b.id,
    title: b.title,
    slug: b.slug,
    featureImage: getImageUrl(b.featureImage, blogImageMap[b.type] ?? blogImageMap['blog']),
    publishedAt: b.publishedAt,
    type: b.type,
    categoryId: b.categoryId || b.category_id || (typeof b.category === 'object' ? String(b.category?.id || '') : null),
    category: b.category || null,
    keywords: b.keywords ?? null,
    content: b.content,
  };
}
function mapInterviewQuestion(item: ApiBlog): InterviewQuestion {
  return {
    id: item.id,
    title: item.title,
    slug: item.slug,
    featureImage: getImageUrl(item.featureImage, 'https://images.unsplash.com/photo-1573497620053-ea5300f94f21?w=800&q=80'),
    publishedAt: item.publishedAt,
    type: item.type,
    categoryId: item.categoryId || item.category_id || (typeof item.category === 'object' ? String(item.category?.id || '') : null),
    category: item.category || null,
    keywords: item.keywords ?? null,
    content: item.content,
  };
}
function mapTutorial(item: ApiBlog): Tutorial {
  return {
    id: item.id,
    title: item.title,
    slug: item.slug,
    featureImage: getImageUrl(item.featureImage, 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&q=80'),
    publishedAt: item.publishedAt,
    type: item.type,
    categoryId: item.categoryId || item.category_id || (typeof item.category === 'object' ? String(item.category?.id || '') : null),
    category: item.category || null,
    keywords: item.keywords ?? null,
    content: item.content,
  };
}

interface HomeState {
  hero: HeroData;
  features: Feature[];
  courses: Course[];
  allActiveCourses: Course[];
  masterPrograms: Course[];
  blogs: Blog[];
  interviewQuestions: InterviewQuestion[];
  categories: Category[];
  categoryCoursesPage: CoursesPage | null;
  currentCategory: Category | null;
  courseDetail: CourseDetail | null;
  courseSections: CourseSection[];
  activeResource: { title: string; type: string; slug: string; category?: string } | null;
  loading: {
    courses: boolean;
    masterPrograms: boolean;
    blogs: boolean;
    interviewQuestions: boolean;
    tutorials: boolean;
    categories: boolean;
    categoryCourses: boolean;
    courseDetail: boolean;
    courseSections: boolean;
    publicPages: boolean;
    payment: boolean;
  };
  tutorials: Tutorial[];
  trainers: Trainer[];
  publicPages: PublicPage[];
  blogsPage: ResourcePage<Blog> | null;
  tutorialsPage: ResourcePage<Tutorial> | null;
  interviewQuestionsPage: ResourcePage<InterviewQuestion> | null;

  currentPayment: any | null;
  paymentUrl: string | null;
  myEnrollments: UserEnrollment[];
  myProfile: any | null;
  publicLinkedinReviews: LinkedinReviewItem[];
  courseReviewStats: Record<string, { avgRating: number; totalReviews: number }>;
  globalOffer: {
    id: string;
    discountPercentage?: string | number;
    price?: string | number;
    livePrice?: string | number | null;
    message: string;
    fromDate: string;
    toDate: string;
  } | null;

  error: string | null;

  setHero: (data: HeroData) => void;
  setFeatures: (data: Feature[]) => void;
  setCourses: (data: Course[]) => void;
  setLoading: (key: keyof HomeState['loading'], value: boolean) => void;
  setError: (msg: string | null) => void;
  fetchCourses: () => Promise<void>;
  fetchMasterPrograms: () => Promise<void>;
  fetchBlogs: () => Promise<void>;
  fetchCategories: (force?: boolean) => Promise<void>;
  fetchCoursesByCategory: (slug: string, page?: number) => Promise<void>;
  fetchAllActiveCourses: () => Promise<void>;
  fetchCategoryBySlug: (slug: string) => Promise<void>;
  fetchCourseBySlug: (slug: string) => Promise<void>;
  fetchCourseSections: (courseId: string) => Promise<void>;
  fetchPublicPages: (force?: boolean) => Promise<void>;
  fetchPublicBlogs: (page?: number, limit?: number) => Promise<void>;
  fetchPublicTutorials: (page?: number, limit?: number) => Promise<void>;
  fetchPublicInterviewQuestions: (page?: number, limit?: number) => Promise<void>;
  fetchInterviewQuestions: () => Promise<void>;
  fetchTutorials: () => Promise<void>;
  fetchTrainers: () => Promise<void>;
  fetchResourceBySlug: (type: string, slug: string) => Promise<any>;
  fetchGlobalOffer: () => Promise<void>;
  fetchAll: () => Promise<void>;

  initiatePayment: (data: InitiatePaymentData) => Promise<{ success: boolean; data?: any; message?: string }>;
  fetchPaymentStatus: (id: string) => Promise<any>;
  reconcilePaymentStatus: (merchantTxnNo: string) => Promise<any>;
  completeUserProfile: (id: string, data: CompleteProfileData) => Promise<{ success: boolean; data?: any; message?: string }>;
  fetchEnrollments: () => Promise<void>;
  fetchCurrentUserProfile: () => Promise<void>;
  createEnquiry: (data: EnquiryData) => Promise<{ success: boolean; data?: any; message?: string }>;
  fetchLinkedInUrl: () => Promise<string | null>;
  fetchGoogleUrl: () => Promise<string | null>;
  fetchPublicLinkedinReviews: (featured?: boolean, limit?: number) => Promise<void>;
  submitReview: (data: SubmitReviewData) => Promise<{ success: boolean; message?: string; data?: any }>;
  fetchCourseReviewStats: () => Promise<void>;
}

export const useHomeStore = create<HomeState>()(
  devtools(
    persist(
      (set, get) => ({

        hero: {
          badge: 'Trusted by 75K+ learners worldwide',
          headline: 'Accelerate Your Tech Career With Expert Guidance',
          subtext: 'Industry-aligned courses with guaranteed placement support. Learn from top experts, build real-world projects, and land your dream job in tech.',
          primaryCTA: { label: 'Explore Courses', href: '/courses' },
          secondaryCTA: { label: 'Request Free Demo' },
          stats: [],
        },

        features: [
          { icon: 'Headphones', title: '24x7 Support', description: 'Round-the-clock assistance from our dedicated support team to help you succeed.', gradient: 'from-blue-500 to-cyan-500' },
          { icon: 'GraduationCap', title: 'Expert Trainers', description: 'Learn from industry veterans with 15+ years of real-world experience.', gradient: 'from-purple-500 to-pink-500' },
          { icon: 'Calendar', title: 'Flexible Scheduling', description: 'Choose your own pace with batch timings that fit your lifestyle.', gradient: 'from-orange-500 to-amber-500' },
          { icon: 'Video', title: 'Live Interactive Classes', description: 'Engage in real-time with instructors and peers through live sessions.', gradient: 'from-green-500 to-emerald-500' },
          { icon: 'MonitorCloud', title: 'Hands-on Projects', description: 'Build real-world applications with guided project-based learning.', gradient: 'from-red-500 to-rose-500' },
          { icon: 'Cloud', title: 'Lifetime LMS Access', description: 'Access course materials, recordings, and resources forever.', gradient: 'from-indigo-500 to-violet-500' },
        ],


        courses: [],
        allActiveCourses: [],
        interviewQuestions: [],
        masterPrograms: [],
        blogs: [],
        tutorials: [],
        trainers: [],
        categories: [],
        categoryCoursesPage: null,
        currentCategory: null,
        courseDetail: null,
        courseSections: [],
        activeResource: null,
        publicPages: [],
        blogsPage: null,
        tutorialsPage: null,
        interviewQuestionsPage: null,
        currentPayment: null,
        paymentUrl: null,
        myEnrollments: [],
        myProfile: null,
        publicLinkedinReviews: [],
        courseReviewStats: {},
        globalOffer: null,
        loading: {
          courses: false,
          masterPrograms: false,
          blogs: false,
          interviewQuestions: false,
          tutorials: false,
          categories: false,
          categoryCourses: false,
          courseDetail: false,
          courseSections: false,
          publicPages: false,
          payment: false,
        },
        error: null,

        setHero: (data) => set({ hero: data }),
        setFeatures: (data) => set({ features: data }),
        setCourses: (data) => set({ courses: data }),
        setLoading: (key, value) =>
          set((state) => ({ loading: { ...state.loading, [key]: value } })),
        setError: (msg) => set({ error: msg }),



        fetchCourses: async () => {
          if (get().courses.length > 0 || get().loading.courses) return;
          set((state) => ({ loading: { ...state.loading, courses: true }, error: null }));
          try {
            await get().fetchCourseReviewStats();
            const [homeRes, offersRes] = await Promise.allSettled([
              axiosClient.get('/public/home'),
              axiosClient.get('/public/course-offers?limit=100'),
            ]);
            const homeData = homeRes.status === 'fulfilled' ? homeRes.value.data : null;
            const mapped: Course[] = homeData?.data?.featuredCourses?.map(mapCourse) || [];

            // Resolve active global offer from public endpoint
            let globalOffer = homeData?.data?.globalOffer || null;
            if (!globalOffer && offersRes.status === 'fulfilled') {
              const items = offersRes.value.data?.data?.items || offersRes.value.data?.data || [];
              const now = new Date(); now.setHours(0,0,0,0);
              const found = items.find((o: any) => {
                if (o.courseId) return false;
                const s = new Date(o.fromDate); s.setHours(0,0,0,0);
                const e = new Date(o.toDate); e.setHours(23,59,59,999);
                return now >= s && now <= e;
              });
              if (found) globalOffer = { 
                id: found.id, 
                price: Number(found.price), 
                discountPercentage: Number(found.price), 
                livePrice: found.livePrice !== undefined && found.livePrice !== null ? Number(found.livePrice) : (found.live_price !== undefined && found.live_price !== null ? Number(found.live_price) : null),
                message: found.message || '', 
                fromDate: found.fromDate, 
                toDate: found.toDate 
              };
            }

            set((state) => ({
              courses: mapped,
              globalOffer,
              loading: { ...state.loading, courses: false },
            }));
          } catch (error: any) {
            const message = error?.response?.data?.message || 'Failed to load courses';
            set((state) => ({
              error: message,
              loading: { ...state.loading, courses: false },
            }));
          }
        },

        fetchMasterPrograms: async () => {
          if (get().masterPrograms.length > 0 || get().loading.masterPrograms) return;
          set((s) => ({ loading: { ...s.loading, masterPrograms: true }, error: null }));
          try {
            const { data } = await axiosClient.get('/public/home');
            set((s) => ({
              masterPrograms: data.data.featuredMasterPrograms.map(mapCourse),
              globalOffer: data.data.globalOffer || null,
              loading: { ...s.loading, masterPrograms: false },
            }));
          } catch (err: any) {
            set((s) => ({
              error: err?.response?.data?.message || 'Failed to load master programs',
              loading: { ...s.loading, masterPrograms: false },
            }));
          }
        },
        fetchBlogs: async () => {
          if (get().blogs.length > 0 || get().loading.blogs) return;
          set((s) => ({ loading: { ...s.loading, blogs: true }, error: null }));
          try {
            const { data } = await axiosClient.get('/public/home');
            set((s) => ({
              blogs: data.data.latestBlogs.map(mapBlog),
              loading: { ...s.loading, blogs: false },
            }));
          } catch (err: any) {
            set((s) => ({
              error: err?.response?.data?.message || 'Failed to load blogs',
              loading: { ...s.loading, blogs: false },
            }));
          }
        },
        fetchCategories: async (force?: boolean) => {
          if (!force && (get().categories.length > 0 || get().loading.categories)) return;
          set((s) => ({ loading: { ...s.loading, categories: true }, error: null }));
          try {
            const { data } = await axiosClient.get('/public/categories');
            set((s) => ({
              categories: data.data,
              loading: { ...s.loading, categories: false },
            }));
          } catch (err: any) {
            set((s) => ({
              error: err?.response?.data?.message || 'Failed to load categories',
              loading: { ...s.loading, categories: false },
            }));
          }
        },

        fetchCoursesByCategory: async (slug, page = 1) => {
          console.log("[homeStore] fetchCoursesByCategory called with slug:", slug, "page:", page);
          set((s) => ({ loading: { ...s.loading, categoryCourses: true }, error: null }));
          try {
            if (get().allActiveCourses.length === 0) {
              await get().fetchAllActiveCourses();
            }

            let filtered = get().allActiveCourses;
            if (slug) {
              const cleanSlug = slug.toLowerCase();
              filtered = get().allActiveCourses.filter((c: any) => {
                const cSlug = (c.categorySlug || c.category?.slug || '').toLowerCase();
                const cCatName = (typeof c.category === 'object' ? c.category?.title : c.category || '').toLowerCase();
                const cCatId = (c.categoryId || '').toLowerCase();

                if (cSlug === cleanSlug || cCatId === cleanSlug || cCatName === cleanSlug) return true;
                if (cleanSlug === 'free-courses' && (cSlug.includes('free') || cCatName.includes('free') || c.price === "0" || Number(c.price) === 0)) return true;
                if (cleanSlug === 'cloud-computing-devops' && (cSlug.includes('cloud') || cSlug.includes('devops') || cCatName.includes('cloud') || cCatName.includes('devops') || c.title.toLowerCase().includes('devops') || c.title.toLowerCase().includes('cloud'))) return true;
                if ((cleanSlug === 'ai-machine-learning' || cleanSlug === 'ai-ml') && (cSlug.includes('ai') || cSlug.includes('ml') || cCatName.includes('ai') || cCatName.includes('machine learning'))) return true;
                if ((cleanSlug === 'data-science-business-analytics' || cleanSlug === 'data-science') && (cSlug.includes('data-science') || cCatName.includes('data science') || cCatName.includes('analytics'))) return true;
                if (cleanSlug === 'agentic-ai' && (cSlug.includes('agentic') || cCatName.includes('agentic'))) return true;
                if (cleanSlug === 'generative-ai' && (cSlug.includes('generative') || cCatName.includes('generative') || cCatName.includes('genai'))) return true;
                if (cleanSlug === 'cyber-security' && (cSlug.includes('security') || cCatName.includes('security') || cCatName.includes('cyber'))) return true;
                if (cleanSlug === 'digital-marketing' && (cSlug.includes('marketing') || cCatName.includes('marketing'))) return true;
                if (cleanSlug === 'bi-visualization' && (cSlug.includes('bi') || cCatName.includes('bi') || cCatName.includes('visualization'))) return true;
                if (cleanSlug === 'software-development' && (cSlug.includes('software') || cCatName.includes('software') || cCatName.includes('development') || cCatName.includes('python') || cCatName.includes('coding'))) return true;

                return false;
              });
              if (cleanSlug === 'free-courses') {
                filtered = filtered.map(c => ({
                  ...c,
                  price: "0"
                }));
              }
            }
            const limit = 12;
            const total = filtered.length;
            const totalPages = Math.ceil(total / limit);
            const startIndex = (page - 1) * limit;
            const paginatedItems = filtered.slice(startIndex, startIndex + limit);

            console.log("[homeStore] filtered count in memory:", total, paginatedItems.map(p => p.title));

            set((s) => ({
              categoryCoursesPage: {
                items: paginatedItems,
                pagination: {
                  page,
                  limit,
                  total,
                  totalPages
                },
              },
              loading: { ...s.loading, categoryCourses: false },
            }));
          } catch (err: any) {
            console.error("[homeStore] fetchCoursesByCategory failed:", err);
            set((s) => ({
              error: err?.response?.data?.message || 'Failed to load courses',
              loading: { ...s.loading, categoryCourses: false },
            }));
          }
        },

        fetchAllActiveCourses: async () => {
          if (get().allActiveCourses.length > 0 || get().loading.courses) return;
          try {
            await get().fetchCourseReviewStats();
            const [res1, res2, res3] = await Promise.all([
              axiosClient.get(`/public/courses?page=1&limit=100`),
              axiosClient.get(`/public/courses?page=2&limit=100`),
              axiosClient.get(`/public/courses?page=3&limit=100`)
            ]);

            const allItems = [
              ...(res1.data?.data?.items || []),
              ...(res2.data?.data?.items || []),
              ...(res3.data?.data?.items || [])
            ];

            const uniqueItems = Array.from(new Map(allItems.map((item: any) => [item.id, item])).values());
            const mapped = uniqueItems
              .filter((c: any) => (c.status || '').toLowerCase() === 'active')
              .map(mapCourse);

            set({ allActiveCourses: mapped });
          } catch (err) {
            console.error("[homeStore] fetchAllActiveCourses failed:", err);
          }
        },

        fetchCategoryBySlug: async (slug) => {
          try {
            const { data } = await axiosClient.get(`/public/categories/${slug}`);
            set({ currentCategory: data.data });
          } catch {
            // fallback — find from already loaded categories
            set((s) => ({
              currentCategory: s.categories.find((c) => c.slug === slug) ?? null,
            }));
          }
        },
        // fetchCourseBySlug: async (slug) => {
        //   set((s) => ({ loading: { ...s.loading, courseDetail: true }, error: null }));
        //   try {
        //     const { data } = await axiosClient.get(`/public/courses/${slug}`);
        //     const rawCourse = data.data;
        //     if (rawCourse && rawCourse.sections) {
        //       rawCourse.sections = rawCourse.sections.map((sec: any) => ({
        //         ...sec,
        //         sectionId: sec.sectionId || sec.section_id || "",
        //         courseId: sec.courseId || sec.course_id || "",
        //         createdAt: sec.createdAt || sec.created_at || "",
        //         updatedAt: sec.updatedAt || sec.updated_at || "",
        //       }));
        //     }
        //     set((s) => ({
        //       courseDetail: data.data,
        //       loading: { ...s.loading, courseDetail: false },
        //     }));
        //   } catch (err: any) {
        //     set((s) => ({
        //       error: err?.response?.data?.message || 'Failed to load course',
        //       loading: { ...s.loading, courseDetail: false },
        //     }));
        //   }
        // },

        fetchCourseBySlug: async (slug) => {
          const cleanS = (s?: string) => (s || '').replace(/\.html$/i, '');
          const isSameCourse = cleanS(get().courseDetail?.slug) === cleanS(slug);
          if (get().loading.courseDetail && isSameCourse) return;
          set((s) => ({ 
            courseDetail: isSameCourse ? get().courseDetail : null,
            courseSections: isSameCourse ? get().courseSections : [],
            loading: { ...s.loading, courseDetail: true }, 
            error: null 
          }));
          try {
            const altSlug = slug.endsWith('.html') ? slug.replace(/\.html$/i, '') : `${slug}.html`;

            // Fetch course detail + global offer in parallel
            const [courseRes, offersRes] = await Promise.allSettled([
              axiosClient.get(`/public/courses/${slug}`).catch(() => axiosClient.get(`/public/courses/${altSlug}`)),
              axiosClient.get('/public/course-offers?limit=100'),
            ]);

            let rawCourse = courseRes.status === 'fulfilled' ? courseRes.value.data?.data : null;
            if (!rawCourse) {
              try {
                const altRes = await axiosClient.get(`/public/courses/${altSlug}`);
                rawCourse = altRes.data?.data || null;
              } catch {}
            }

            if (rawCourse) {
              // Unifies sections array placement whether it comes as 'sections' or 'courseSections'
              const rawSections = rawCourse.sections || rawCourse.courseSections || [];

              rawCourse.sections = rawSections.map((sec: any) => {
                // ─── UNIFIED CONTENT FALLBACK SYSTEM ───
                // If root content is blank or empty '[]', immediately pull from nested section template data content node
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
                  content: consolidatedContentStr, // Holds verified valid string row data array mapping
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

              // Map public offers if they exist in the response
              if (rawCourse.offers && Array.isArray(rawCourse.offers)) {
                rawCourse.offers = rawCourse.offers.map((offer: any) => ({
                  id: offer.id,
                  courseId: offer.courseId || offer.course_id || "",
                  fromDate: offer.fromDate || offer.from_date || "",
                  toDate: offer.toDate || offer.to_date || "",
                  price: offer.price,
                  livePrice: offer.livePrice || offer.live_price,
                  message: offer.message
                }));
              } else {
                rawCourse.offers = [];
              }
            }

            // Resolve the currently active global offer from the live API.
            // Do not keep a persisted offer after the backend reports none.
            let globalOffer = rawCourse?.globalOffer || null;
            if (!globalOffer && offersRes.status === 'fulfilled') {
              const items = offersRes.value.data?.data?.items || offersRes.value.data?.data || [];
              const now = new Date(); now.setHours(0, 0, 0, 0);
              const found = items.find((o: any) => {
                if (o.courseId) return false;
                const s = new Date(o.fromDate); s.setHours(0, 0, 0, 0);
                const e = new Date(o.toDate); e.setHours(23, 59, 59, 999);
                if (isNaN(s.getTime()) || isNaN(e.getTime())) return true;
                return now >= s && now <= e;
              });
              if (found) globalOffer = { 
                id: found.id, 
                price: Number(found.price), 
                discountPercentage: Number(found.price), 
                livePrice: found.livePrice !== undefined && found.livePrice !== null ? Number(found.livePrice) : (found.live_price !== undefined && found.live_price !== null ? Number(found.live_price) : null),
                message: found.message || '', 
                fromDate: found.fromDate, 
                toDate: found.toDate 
              };
            }

            set((s) => ({
              courseDetail: rawCourse,
              globalOffer,
              loading: { ...s.loading, courseDetail: false },
            }));
          } catch (err: any) {
            set((s) => ({
              error: err?.response?.data?.message || 'Failed to load course details',
              loading: { ...s.loading, courseDetail: false },
            }));
          }
        },


        fetchCourseSections: async (courseId) => {
          if (get().loading.courseSections && get().courseSections[0]?.courseId === courseId) return;
          set((s) => ({ loading: { ...s.loading, courseSections: true }, error: null }));
          try {
            const { data } = await axiosClient.get(`/public/course-sections?courseId=${courseId}`);
            if (get().courseDetail?.id !== courseId) return;
            const rawSections = data.data || [];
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

            set((s) => ({
              courseSections: sortedSections,
              loading: { ...s.loading, courseSections: false },
            }));
          } catch (err: any) {
            set((s) => ({
              error: err?.response?.data?.message || 'Failed to load course sections',
              loading: { ...s.loading, courseSections: false },
            }));
          }
        },
        fetchPublicPages: async (force = false) => {
          if (!force && (get().publicPages.length > 0 || get().loading.publicPages)) return;
          set((s) => ({ loading: { ...s.loading, publicPages: true }, error: null }));
          try {
            const { data } = await axiosClient.get('/public/pages');
            set((s) => ({
              publicPages: data.data,
              loading: { ...s.loading, publicPages: false },
            }));
          } catch (err: any) {
            set((s) => ({
              error: err?.response?.data?.message || 'Failed to load public pages',
              loading: { ...s.loading, publicPages: false },
            }));
          }
        },

        // ─── Fetch Global Active Offer ──────────────────────────────────────────
        fetchGlobalOffer: async () => {
          try {
            const offersRes = await axiosClient.get('/public/course-offers?limit=100');
            const items = offersRes.data?.data?.items || offersRes.data?.data || [];
            const now = new Date(); now.setHours(0, 0, 0, 0);
            const found = items.find((o: any) => {
              if (o.courseId) return false;
              const s = new Date(o.fromDate); s.setHours(0, 0, 0, 0);
              const e = new Date(o.toDate); e.setHours(23, 59, 59, 999);
              if (isNaN(s.getTime()) || isNaN(e.getTime())) return true;
              return now >= s && now <= e;
            });
            if (found) {
              set({
                globalOffer: {
                  id: found.id,
                  price: Number(found.price),
                  discountPercentage: Number(found.price),
                  livePrice: found.livePrice !== undefined && found.livePrice !== null ? Number(found.livePrice) : (found.live_price !== undefined && found.live_price !== null ? Number(found.live_price) : null),
                  message: found.message || 'LIMITED PERIOD OFFER',
                  fromDate: found.fromDate,
                  toDate: found.toDate
                }
              });
            } else {
              set({ globalOffer: null });
            }
          } catch (err) {
            console.error('Failed to fetch global offer', err);
          }
        },

        // ─── Fetch All at Once (use this in page.tsx) ────────────────────────────
        fetchAll: async () => {
          const state = get();
          if (state.loading.courses || state.loading.categories || (state.courses.length > 0 && state.categories.length > 0)) {
            return;
          }
          set({
            loading: { courses: true, masterPrograms: true, blogs: true, interviewQuestions: true, tutorials: true, categories: true, categoryCourses: true, courseDetail: true, courseSections: true, publicPages: true, payment: false },
            error: null,
          });
          try {
            // Fetch home data + categories + offers in parallel
            const [homeRes, catRes, offersRes] = await Promise.allSettled([
              axiosClient.get('/public/home'),
              axiosClient.get('/public/categories'),
              axiosClient.get('/public/course-offers?limit=100'),
            ]);
            const d = homeRes.status === 'fulfilled' ? homeRes.value.data?.data : null;
            const categoriesData = catRes.status === 'fulfilled' ? catRes.value.data?.data : [];

            let globalOffer = d?.globalOffer || null;
            if (!globalOffer && offersRes.status === 'fulfilled') {
              const items = offersRes.value.data?.data?.items || offersRes.value.data?.data || [];
              const now = new Date(); now.setHours(0, 0, 0, 0);
              const found = items.find((o: any) => {
                if (o.courseId) return false;
                const s = new Date(o.fromDate); s.setHours(0, 0, 0, 0);
                const e = new Date(o.toDate); e.setHours(23, 59, 59, 999);
                return now >= s && now <= e;
              });
              if (found) globalOffer = { 
                id: found.id, 
                price: Number(found.price), 
                discountPercentage: Number(found.price), 
                livePrice: found.livePrice !== undefined && found.livePrice !== null ? Number(found.livePrice) : (found.live_price !== undefined && found.live_price !== null ? Number(found.live_price) : null),
                message: found.message || '', 
                fromDate: found.fromDate, 
                toDate: found.toDate 
              };
            }

            set({
              courses: d?.featuredCourses?.map(mapCourse) || [],
              masterPrograms: d?.featuredMasterPrograms?.map(mapCourse) || [],
              blogs: d?.latestBlogs?.map(mapBlog) || [],
              interviewQuestions: d?.latestInterviewQuestions?.map(mapInterviewQuestion) || [],
              tutorials: d?.latestTutorials?.map(mapTutorial) || [],
              categories: categoriesData,
              trainers: d?.featuredTrainers || [],
              globalOffer,
              loading: { courses: false, masterPrograms: false, blogs: false, interviewQuestions: false, tutorials: false, categories: false, categoryCourses: false, courseDetail: false, courseSections: false, publicPages: false, payment: false },
            });
          } catch (err: any) {
            set({
              error: err?.response?.data?.message || 'Failed to load home data',
              loading: { courses: false, masterPrograms: false, blogs: false, interviewQuestions: false, tutorials: false, categories: false, categoryCourses: false, courseDetail: false, courseSections: false, publicPages: false, payment: false },
            });
          }
        },

        // Add this separate action too:
        fetchInterviewQuestions: async () => {
          if (get().interviewQuestions.length > 0 || get().loading.interviewQuestions) return;
          set((s) => ({ loading: { ...s.loading, interviewQuestions: true }, error: null }));
          try {
            const { data } = await axiosClient.get('/public/interview-questions?page=1&limit=100');
            const items = data.data?.items || data.data || [];
            const mapped = items.map(mapInterviewQuestion);
            set((s) => ({
              interviewQuestions: mapped.length > 0 ? mapped : s.interviewQuestions,
              loading: { ...s.loading, interviewQuestions: false },
            }));
          } catch (err: any) {
            try {
              const { data } = await axiosClient.get('/public/home');
              set((s) => ({
                interviewQuestions: data.data.latestInterviewQuestions.map(mapInterviewQuestion),
                loading: { ...s.loading, interviewQuestions: false },
              }));
            } catch {
              set((s) => ({
                error: err?.response?.data?.message || 'Failed to load interview questions',
                loading: { ...s.loading, interviewQuestions: false },
              }));
            }
          }
        },
        fetchTutorials: async () => {
          if (get().tutorials.length > 0 || get().loading.tutorials) return;
          set((s) => ({ loading: { ...s.loading, tutorials: true }, error: null }));
          try {
            const { data } = await axiosClient.get('/public/tutorials?page=1&limit=100');
            const items = data.data?.items || data.data || [];
            const mapped = items.map(mapTutorial);
            set((s) => ({
              tutorials: mapped.length > 0 ? mapped : s.tutorials,
              loading: { ...s.loading, tutorials: false },
            }));
          } catch (err: any) {
            try {
              const { data } = await axiosClient.get('/public/home');
              set((s) => ({
                tutorials: data.data.latestTutorials.map(mapTutorial),
                loading: { ...s.loading, tutorials: false },
              }));
            } catch {
              set((s) => ({
                error: err?.response?.data?.message || 'Failed to load tutorials',
                loading: { ...s.loading, tutorials: false },
              }));
            }
          }
        },
        fetchTrainers: async () => {
          try {
            const { data } = await axiosClient.get('/public/trainers');
            if (data?.success && Array.isArray(data.data)) {
              const vamshiPhoto = 'https://media.licdn.com/dms/image/v2/D4D03AQGIMQKe7fiUHw/profile-displayphoto-scale_200_200/B4DZpuXiKOHwAc-/0/1762788256814?e=2147483647&v=beta&t=z5MXDF1SzJVnPxlFBmCDwbgKJoqH27Va3sS7B_9L5_8';
              const ameshPhoto = 'https://media.licdn.com/dms/image/v2/D5603AQEcw-WsW_Qf5A/profile-displayphoto-shrink_200_200/B56ZY.d8TBGUAg-/0/1744804759727?e=2147483647&v=beta&t=8svAILW37oAQIcOffmtanNVOP59_GZNUJBrIgeV26yo';
              const mapped = data.data.map((t: any) => {
                const lowerName = (t.name || '').toLowerCase();
                let img = t.image;
                let linkedin = (t.linkedinUrl || t.linkedin_url || '').trim();
                if (lowerName.includes('vamshi')) {
                  if (!img) img = vamshiPhoto;
                  if (!linkedin || !linkedin.includes('/in/') || linkedin.includes('ssh -i')) {
                    linkedin = 'https://www.linkedin.com/in/vamshi-antla-230861311/';
                  }
                } else if (lowerName.includes('amesh')) {
                  if (!img) img = ameshPhoto;
                  if (!linkedin.startsWith('http')) {
                    linkedin = 'https://www.linkedin.com/in/amesh-babu-doppalapudi';
                  }
                }
                return { ...t, image: img, linkedinUrl: linkedin };
              });
              set({ trainers: mapped });
            }
          } catch (err: any) {
            try {
              const { data } = await axiosClient.get('/public/home');
              if (data?.data?.featuredTrainers) {
                set({ trainers: data.data.featuredTrainers });
              }
            } catch {
              console.error('Failed to load trainers', err);
            }
          }
        },

        fetchPublicBlogs: async (page = 1, limit = 12) => {
          if (get().loading.blogs) return;
          set((s) => ({ loading: { ...s.loading, blogs: true }, error: null }));
          try {
            const { data } = await axiosClient.get(`/public/blogs?page=${page}&limit=${limit}`);
            set((s) => ({
              blogsPage: {
                items: data.data.items.map(mapBlog),
                pagination: data.data.pagination,
              },
              loading: { ...s.loading, blogs: false },
            }));
          } catch (err: any) {
            set((s) => ({
              error: err?.response?.data?.message || 'Failed to load blogs',
              loading: { ...s.loading, blogs: false },
            }));
          }
        },
        fetchPublicTutorials: async (page = 1, limit = 12) => {
          if (get().loading.tutorials) return;
          set((s) => ({ loading: { ...s.loading, tutorials: true }, error: null }));
          try {
            const { data } = await axiosClient.get(`/public/tutorials?page=${page}&limit=${limit}`);
            set((s) => ({
              tutorialsPage: {
                items: data.data.items.map(mapTutorial),
                pagination: data.data.pagination,
              },
              loading: { ...s.loading, tutorials: false },
            }));
          } catch (err: any) {
            set((s) => ({
              error: err?.response?.data?.message || 'Failed to load tutorials',
              loading: { ...s.loading, tutorials: false },
            }));
          }
        },
        fetchPublicInterviewQuestions: async (page = 1, limit = 12) => {
          if (get().loading.interviewQuestions) return;
          set((s) => ({ loading: { ...s.loading, interviewQuestions: true }, error: null }));
          try {
            const { data } = await axiosClient.get(`/public/interview-questions?page=${page}&limit=${limit}`);
            set((s) => ({
              interviewQuestionsPage: {
                items: data.data.items.map(mapInterviewQuestion),
                pagination: data.data.pagination,
              },
              loading: { ...s.loading, interviewQuestions: false },
            }));
          } catch (err: any) {
            set((s) => ({
              error: err?.response?.data?.message || 'Failed to load interview questions',
              loading: { ...s.loading, interviewQuestions: false },
            }));
          }
        },
        fetchResourceBySlug: async (type, slug) => {
          try {
            const { data } = await axiosClient.get(`/public/${type}/${slug}`);
            return data.data;
          } catch (err: any) {
            if (err.response?.status === 404) {
              try {
                // Fallback to searching the list API if the detail route doesn't exist
                const { data } = await axiosClient.get(`/public/${type}?search=${slug}`);
                const items = data.data?.items || [];
                const match = items.find((item: any) => item.slug === slug) || items[0];
                if (match) {
                  return match;
                }
              } catch (fallbackErr) {
                console.error(`Fallback failed for ${type} by slug`, fallbackErr);
              }
            }
            console.error(`Failed to fetch ${type} by slug`, err);
            return null;
          }
        },

        initiatePayment: async (data) => {
          set((s) => ({ loading: { ...s.loading, payment: true }, error: null }));
          try {
            const response = await initiateIciciPayment(data);
            if (response.success && response.data) {
              set({
                currentPayment: response.data.payment,
                paymentUrl: response.data.paymentUrl
              });
              return { success: true, data: response.data };
            }
            throw new Error('Payment initiation failed');
          } catch (err: any) {
            const msg = err.response?.data?.message || err.message || 'Payment initiation failed';
            set({ error: msg });
            return { success: false, message: msg };
          } finally {
            set((s) => ({ loading: { ...s.loading, payment: false } }));
          }
        },

        fetchPaymentStatus: async (id) => {
          set((s) => ({ loading: { ...s.loading, payment: true }, error: null }));
          try {
            const response = await getPaymentStatus(id);
            if (response.success && response.data) {
              set({ currentPayment: response.data });
              return response.data;
            }
            return null;
          } catch (err: any) {
            const msg = err.response?.data?.message || err.message || 'Failed to fetch payment status';
            set({ error: msg });
            return null;
          } finally {
            set((s) => ({ loading: { ...s.loading, payment: false } }));
          }
        },

        reconcilePaymentStatus: async (merchantTxnNo) => {
          set((s) => ({ loading: { ...s.loading, payment: true }, error: null }));
          try {
            const response = await checkIciciStatusManually(merchantTxnNo);
            return response;
          } catch (err: any) {
            const msg = err.response?.data?.message || err.message || 'Reconciliation request failed';
            set({ error: msg });
            return null;
          } finally {
            set((s) => ({ loading: { ...s.loading, payment: false } }));
          }
        },

        completeUserProfile: async (id, data) => {
          set((s) => ({ loading: { ...s.loading, payment: true }, error: null }));
          try {
            const response = await completePaidUserProfile(id, data);
            if (response.success && response.data) {
              return { success: true, data: response.data };
            }
            throw new Error('Complete profile failed');
          } catch (err: any) {
            const msg = err.response?.data?.message || err.message || 'Profile completion failed';
            set({ error: msg });
            return { success: false, message: msg };
          } finally {
            set((s) => ({ loading: { ...s.loading, payment: false } }));
          }
        },

        fetchEnrollments: async () => {
          set((s) => ({ loading: { ...s.loading, payment: true }, error: null }));
          try {
            const response = await fetchMyEnrollments();
            if (response.success) {
              set({ myEnrollments: response.data || [] });
            }
          } catch (err: any) {
            console.error('Failed to fetch enrollments', err);
          } finally {
            set((s) => ({ loading: { ...s.loading, payment: false } }));
          }
        },

        fetchCurrentUserProfile: async () => {
          set((s) => ({ loading: { ...s.loading, payment: true }, error: null }));
          try {
            const response = await fetchMyProfile();
            if (response.success) {
              set({ myProfile: response.data || null });
            }
          } catch (err: any) {
            console.error('Failed to fetch user profile', err);
          } finally {
            set((s) => ({ loading: { ...s.loading, payment: false } }));
          }
        },
        createEnquiry: async (data) => {
          try {
            const payload = { ...data };
            
            // Build customValues dynamically
            if (!payload.customValues) {
              payload.customValues = {
                message: payload.message || "",
                country: payload.country || "",
                countryCode: payload.countryCode || "",
                course: payload.course || "",
                selfPaced: payload.selfPaced !== undefined ? payload.selfPaced : false,
                livePrice: payload.livePrice || 0,
                selfPacedPrice: payload.selfPacedPrice !== undefined ? payload.selfPacedPrice : (payload.selfPaced ? payload.livePrice : undefined),
                source: payload.source || "",
              };
            } else {
              // Ensure selfPacedPrice is present in existing customValues if selfPaced is true
              if (payload.selfPaced && payload.customValues.selfPacedPrice === undefined) {
                payload.customValues.selfPacedPrice = payload.selfPacedPrice || payload.customValues.livePrice || payload.livePrice;
              }
            }

            // If user is viewing a blog/tutorial page, capture its context in customValues
            const resource = get().activeResource;
            if (resource) {
              payload.customValues.resourceType = resource.type;
              payload.customValues.resourceTitle = resource.title;
              payload.customValues.resourceSlug = resource.slug;
              if (resource.category) {
                payload.customValues.resourceCategory = resource.category;
              }
            }

            // Enrich lead with explored page & course journey
            const journey = getExploredJourney();
            if (journey.currentPage) {
              payload.customValues.currentPagePath = journey.currentPage.path;
              payload.customValues.currentPageTitle = journey.currentPage.title;
              payload.customValues.pageType = journey.currentPage.pageType;
            }
            if (journey.exploredCourses.length > 0) {
              payload.customValues.exploredCourses = journey.exploredCourses;
            }
            if (journey.exploredPages.length > 0) {
              payload.customValues.exploredPages = journey.exploredPages;
            }
            if (journey.lastExploredCourse && !payload.course) {
              payload.customValues.lastExploredCourse = journey.lastExploredCourse.courseTitle;
            }
            if (Object.keys(journey.utmParams).length > 0) {
              payload.customValues.utmParams = journey.utmParams;
            }

            const response = await axiosClient.post('/public/enquiries', payload);
            return { success: true, data: response.data };
          } catch (err: any) {
            const msg = err.response?.data?.message || err.message || 'Failed to submit enquiry';
            return { success: false, message: msg };
          }
        },
        fetchLinkedInUrl: async () => {
          try {
            const { data } = await axiosClient.get('/auth/linkedin/url');
            if (data.success && data.data?.authorizationUrl) {
              return data.data.authorizationUrl;
            }
            return null;
          } catch (err) {
            console.error('Failed to fetch LinkedIn authorization URL', err);
            return null;
          }
        },
        fetchGoogleUrl: async () => {
          try {
            const { data } = await axiosClient.get('/auth/google/url');
            if (data.success && data.data?.authorizationUrl) {
              return data.data.authorizationUrl;
            }
            return null;
          } catch (err) {
            console.error('Failed to fetch Google authorization URL', err);
            return null;
          }
        },
        fetchPublicLinkedinReviews: async (featured?: boolean, limit?: number) => {
          try {
            const reqLimit = limit || 100;
            let url = `/public/linkedin-reviews?page=1&limit=${reqLimit}`;
            if (featured !== undefined) {
              url += `&featured=${featured}`;
            }

            const [linkedinRes, courseReviewsRes] = await Promise.allSettled([
              axiosClient.get(url),
              axiosClient.get(`/public/reviews?limit=${reqLimit}`)
            ]);

            let combined: any[] = [];

            if (linkedinRes.status === 'fulfilled' && linkedinRes.value.data?.success) {
              const items = linkedinRes.value.data.data?.items || (Array.isArray(linkedinRes.value.data.data) ? linkedinRes.value.data.data : []);
              const mappedLinkedinItems = items.map((r: any) => {
                const authorName = (r.reviewerName || r.reviewer_name || r.author_name || r.name || 'Verified Professional').trim();
                const directUrl = r.reviewerProfileUrl || r.reviewer_profile_url || r.reviewUrl || r.review_url || r.author_profile_url;
                const hasValidDirectUrl = typeof directUrl === 'string' && directUrl.startsWith('http') && !directUrl.includes('waitfor') && !directUrl.includes('ssh -i') && directUrl.includes('/in/');
                const slug = authorName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
                const finalReviewUrl = hasValidDirectUrl
                  ? directUrl
                  : (typeof directUrl === 'string' && directUrl.startsWith('http') ? directUrl : `https://www.linkedin.com/in/${slug}`);

                return {
                  id: r.id || `li-${authorName}`,
                  author_name: authorName,
                  author_title: r.reviewerHeadline || r.reviewer_headline || r.author_title || 'Verified Professional',
                  content: r.reviewText || r.review_text || r.content || r.quote || '',
                  rating: Math.max(1, Math.min(5, Number(r.rating || 5))),
                  author_avatar: r.reviewerAvatarUrl || r.reviewer_avatar_url || r.author_avatar || null,
                  reviewUrl: finalReviewUrl,
                  isLinkedin: true
                };
              });
              combined = [...mappedLinkedinItems];
            }

            if (courseReviewsRes.status === 'fulfilled' && courseReviewsRes.value.data?.success) {
              const items = courseReviewsRes.value.data.data?.items || (Array.isArray(courseReviewsRes.value.data.data) ? courseReviewsRes.value.data.data : []);
              
              // Option 1: Include only verified LinkedIn learner reviews (logged in via LinkedIn with a real profile URL)
              const linkedinReviews = items.filter((r: any) => {
                const name = r.userName || r.user_name || r.name;
                const text = r.review || r.comment || r.review_text || r.reviewText;
                if (!name || typeof name !== 'string' || name.trim().length < 2) return false;
                if (!text || typeof text !== 'string' || text.trim().length < 5) return false;
                const lowerName = name.toLowerCase();
                if (lowerName.includes('waitfor') || lowerName.includes('sleep') || lowerName.includes('1 waitfor')) return false;

                const socialType = r.user_social_type || r.social_type || r.user?.socialType;
                const directUrl = r.reviewerProfileUrl || r.user_profile_url || r.user_linkedin_url || r.user?.profileUrl;
                const hasValidDirectUrl = typeof directUrl === 'string' && directUrl.startsWith('http') && directUrl.includes('linkedin.com/in/') && !directUrl.includes('search');

                return socialType === 'linkedin' && hasValidDirectUrl;
              });

              const mappedCourseReviews = linkedinReviews.map((r: any) => {
                const authorName = (r.userName || r.user_name || r.name || 'Verified Learner').trim();
                const directUrl = (r.reviewerProfileUrl || r.user_profile_url || r.user_linkedin_url || r.user?.profileUrl).trim();

                const rawAvatar = r.user_avatar || r.userAvatar || r.user?.avatar || r.avatarUrl || null;

                return {
                  id: r.id || `cr-${authorName}`,
                  author_name: authorName,
                  author_title: r.courseTitle || r.course_title ? `${r.courseTitle || r.course_title} Training` : 'OnlineITGuru Learner',
                  content: r.review || r.comment || r.review_text || r.reviewText,
                  rating: Math.max(1, Math.min(5, Number(r.rating || 5))),
                  author_avatar: rawAvatar,
                  reviewUrl: directUrl,
                  isLinkedin: true
                };
              });

              combined = [...combined, ...mappedCourseReviews];
            }

            console.log("🔗 [Verified Learner & LinkedIn Reviews]:", combined);
            set({ publicLinkedinReviews: combined });
          } catch (err) {
            console.error('Failed to fetch public LinkedIn reviews', err);
            set({ publicLinkedinReviews: [] });
          }
        },
        submitReview: async (reviewData: SubmitReviewData) => {
          try {
            const data = await submitCourseReview(reviewData);
            return data;
          } catch (err: any) {
            console.error('Failed to submit course review', err);
            return {
              success: false,
              message: err?.response?.data?.message || 'Failed to submit review'
            };
          }
        },
        fetchCourseReviewStats: async () => {
          try {
            // API caps `limit` at 100 per page, so page through all results.
            const pageSize = 100;
            const maxPages = 20; // safety cap (~2000 reviews)

            const firstPage = await axiosClient.get(`/public/reviews?limit=${pageSize}&page=1`);
            if (!firstPage.data?.success) return;

            const allItems: any[] = [...(firstPage.data.data?.items || (Array.isArray(firstPage.data.data) ? firstPage.data.data : []))];
            const totalPages = Math.min(firstPage.data.data?.pagination?.totalPages || 1, maxPages);

            if (totalPages > 1) {
              const remainingPages = await Promise.allSettled(
                Array.from({ length: totalPages - 1 }, (_, i) =>
                  axiosClient.get(`/public/reviews?limit=${pageSize}&page=${i + 2}`)
                )
              );
              remainingPages.forEach((res) => {
                if (res.status === 'fulfilled' && res.value.data?.success) {
                  const items = res.value.data.data?.items || (Array.isArray(res.value.data.data) ? res.value.data.data : []);
                  allItems.push(...items);
                }
              });
            }

            const grouped: Record<string, { sum: number; count: number }> = {};
            allItems.forEach((r: any) => {
              const status = (r.status || 'approved').toString().toLowerCase();
              if (status !== 'approved') return;

              const cId = r.courseId || r.course_id || (r.course && typeof r.course === 'object' ? r.course.id : null);
              const cSlug = r.courseSlug || (r.course && typeof r.course === 'object' ? r.course.slug : null);
              const cTitle = (r.courseTitle || (r.course && typeof r.course === 'object' ? r.course.title : null) || '').toLowerCase().trim();
              const ratingVal = parseFloat(r.rating) || 5;

              const keys = Array.from(new Set([cId, cSlug, cTitle].filter(Boolean)));
              keys.forEach((k: string) => {
                if (!grouped[k]) grouped[k] = { sum: 0, count: 0 };
                grouped[k].sum += ratingVal;
                grouped[k].count += 1;
              });
            });

            const stats: Record<string, { avgRating: number; totalReviews: number }> = {};
            Object.keys(grouped).forEach((key) => {
              stats[key] = {
                avgRating: grouped[key].sum / grouped[key].count,
                totalReviews: grouped[key].count,
              };
            });

            set({ courseReviewStats: stats });
          } catch (err) {
            console.error('Failed to fetch course review stats', err);
          }
        },
      }), {
      name: 'home-storage',
      partialize: (state) => ({
        courses: state.courses,
        masterPrograms: state.masterPrograms,
        blogs: state.blogs,
        interviewQuestions: state.interviewQuestions,
        categories: state.categories,
        tutorials: state.tutorials,
        publicPages: state.publicPages,
        globalOffer: state.globalOffer,
      }),
    })
  ));
