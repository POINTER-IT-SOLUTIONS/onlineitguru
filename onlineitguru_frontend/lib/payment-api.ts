import axiosClient from './axios-client';

export interface InitiatePaymentData {
    courseId: string;
    priceType: 'self_paced' | 'live_online';
    name: string;
    email: string;
    phone: string;
    country?: string;
    countryCode?: string;
    state?: string;
    gstNumber?: string;
    promoCode?: string;
    amount?: number;
    courseTitle?: string;
    selectedMode?: string;
    selfPacedPrice?: string | number;
    liveOnlinePrice?: string | number;
}

export interface InitiatePaymentResponse {
    success: boolean;
    data: {
        payment: {
            id: string;
            userId: string | null;
            userName: string;
            userEmail: string;
            userPhone: string;
            courseId: string;
            courseTitle: string;
            courseSlug: string;
            merchantTxnNo: string;
            gateway: string;
            amount: string;
            currencyCode: string;
            status: string;
            gatewayTxnId: string | null;
            gatewayPaymentId: string | null;
            paymentMode: string | null;
            paymentInstrument: string | null;
            secureHashVerified: boolean;
            failureReason: string | null;
            paidAt: string | null;
            createdAt: string;
        };
        paymentUrl: string;
        merchantTxnNo: string;
        course: {
            id: string;
            title: string;
            slug: string;
        };
    };
}

export interface PaymentStatusResponse {
    success: boolean;
    data: {
        id: string;
        userId: string | null;
        userName: string;
        userEmail: string;
        userPhone: string;
        courseId: string;
        courseTitle: string;
        courseSlug: string;
        merchantTxnNo: string;
        gateway: string;
        amount: string;
        currencyCode: string;
        status: string;
        gatewayTxnId: string | null;
        gatewayPaymentId: string | null;
        paymentMode: string | null;
        paymentInstrument: string | null;
        secureHashVerified: boolean;
        failureReason: string | null;
        paidAt: string | null;
    };
}

export interface CompleteProfileData {
    email: string;
    name: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
    password?: string;
}

export interface CompleteProfileResponse {
    success: boolean;
    data: {
        user: {
            id: string;
            name: string;
            firstName: string;
            lastName: string;
            status: string;
            email: string;
            phone: string;
            roles: string[];
        };
        payment: {
            id: string;
            status: string;
            userId: string;
        };
    };
}

export interface UserEnrollment {
    id: string;
    userId: string;
    courseId: string;
    paymentId: string;
    status: string;
    enrolledAt: string;
    course: {
        id: string;
        title: string;
        slug: string;
        subtitle: string;
        description: string;
        previewImage: string | null;
        duration: string;
        trainingFormat: string;
    };
    payment: {
        amount: string;
        currencyCode: string;
        merchantTxnNo: string;
        gatewayTxnId: string | null;
    };
}

export interface EnrolledCoursesResponse {
    success: boolean;
    count: number;
    data: UserEnrollment[];
}

export const initiateIciciPayment = async (data: InitiatePaymentData): Promise<InitiatePaymentResponse> => {
    const response = await axiosClient.post<InitiatePaymentResponse>('/payments/icici/initiate', data);
    return response.data;
};

export const getPaymentStatus = async (id: string): Promise<PaymentStatusResponse> => {
    const response = await axiosClient.get<PaymentStatusResponse>(`/payments/${id}`);
    return response.data;
};

export const checkIciciStatusManually = async (merchantTxnNo: string): Promise<any> => {
    const response = await axiosClient.post<any>(`/payments/icici/status/${merchantTxnNo}`);
    return response.data;
};

export const completePaidUserProfile = async (id: string, data: CompleteProfileData): Promise<CompleteProfileResponse> => {
    const response = await axiosClient.post<CompleteProfileResponse>(`/payments/${id}/complete-profile`, data);
    return response.data;
};

export const fetchMyEnrollments = async (): Promise<EnrolledCoursesResponse> => {
    const response = await axiosClient.get<EnrolledCoursesResponse>('/auth/me/enrollments');
    return response.data;
};

export const fetchMyProfile = async (): Promise<any> => {
    const response = await axiosClient.get<any>('/auth/me');
    return response.data;
};
