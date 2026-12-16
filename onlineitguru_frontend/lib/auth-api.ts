import axiosClient from './axios-client';

export interface RegisterUserData {
    email: string;
    password?: string;
    name?: string;
    loginType?: string;
    clickid?: string;
    trackingData?: Record<string, string>;
}

export interface LoginUserData {
    email: string;
    password?: string;
}

export interface UserResponse {
    id: string;
    name: string;
    email: string;
    roles: string[];
    avatar?: string | null;
    firstName?: string | null;
    lastName?: string | null;
    phone?: string | null;
    socialId?: string | null;
    socialType?: string | null;
    linkedinUrl?: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface AuthResponse {
    success: boolean;
    message?: string;
    data?: {
        token: string;
        user: UserResponse;
    };
}

export const registerUser = async (data: RegisterUserData): Promise<AuthResponse> => {
    const response = await axiosClient.post<AuthResponse>('/auth/register', data);
    return response.data;
};

export const loginUser = async (data: LoginUserData): Promise<AuthResponse> => {
    const response = await axiosClient.post<AuthResponse>('/auth/user/login', data);
    return response.data;
};

export const loginAdmin = async (data: LoginUserData): Promise<AuthResponse> => {
    const response = await axiosClient.post<AuthResponse>('/auth/admin/login', data);
    return response.data;
};

export const fetchUserProfile = async (id: string): Promise<AuthResponse> => {
    const response = await axiosClient.get<AuthResponse>(`/auth/user/profile/${id}`);
    return response.data;
};

export const loginLinkedIn = async (code: string, state?: string): Promise<AuthResponse> => {
    const response = await axiosClient.post<AuthResponse>('/auth/linkedin/login', { code, state });
    return response.data;
};

export const loginGoogle = async (code: string, state?: string): Promise<AuthResponse> => {
    const response = await axiosClient.post<AuthResponse>('/auth/google/login', { code, state });
    return response.data;
};

export const fetchCurrentUser = async (config?: {
    skipUnauthorizedHandler?: boolean;
}): Promise<AuthResponse> => {
    const response = await axiosClient.get<AuthResponse>('/auth/me', {
        // Custom flag read by axios-client interceptor
        ...(config?.skipUnauthorizedHandler ? { skipUnauthorizedHandler: true } : {}),
    } as Parameters<typeof axiosClient.get>[1]);
    return response.data;
};

export const updateUserProfile = async (data: { name?: string; phone?: string; linkedinUrl?: string }): Promise<AuthResponse> => {
    const response = await axiosClient.post<AuthResponse>('/auth/me', data);
    return response.data;
};

export const requestForgotPassword = async (email: string): Promise<{ success: boolean; message?: string }> => {
    const response = await axiosClient.post('/auth/forgot-password', { email });
    return response.data;
};

export const verifyResetOtp = async (email: string, otp: string): Promise<{ success: boolean; message?: string }> => {
    const response = await axiosClient.post('/auth/verify-reset-otp', { email, otp });
    return response.data;
};

export const resetPassword = async (email: string, otp: string, newPassword: string): Promise<{ success: boolean; message?: string }> => {
    const response = await axiosClient.post('/auth/reset-password', { email, otp, newPassword });
    return response.data;
};

export interface SubmitReviewData {
    courseId: string;
    rating: number;
    review: string;
    userName: string;
}

export const submitCourseReview = async (data: SubmitReviewData): Promise<any> => {
    const response = await axiosClient.post('/public/reviews', data);
    return response.data;
};

