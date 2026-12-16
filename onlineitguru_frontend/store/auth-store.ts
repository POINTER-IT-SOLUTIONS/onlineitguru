import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { registerUser, loginUser, loginAdmin, fetchUserProfile, loginLinkedIn, loginGoogle, fetchCurrentUser, updateUserProfile, requestForgotPassword, verifyResetOtp, resetPassword, RegisterUserData, LoginUserData, UserResponse } from '../lib/auth-api';
import axios from 'axios';
import { registerUnauthorizedHandler } from '../lib/axios-client';

interface AuthState {
    user: UserResponse | null;
    isLoading: boolean;
    error: string | null;
    hasHydrated: boolean;
    setHasHydrated: (value: boolean) => void;
    register: (data: RegisterUserData) => Promise<{ success: boolean; message?: string }>;
    login: (data: LoginUserData) => Promise<{ success: boolean; message?: string }>;
    loginAdmin: (data: LoginUserData) => Promise<{ success: boolean; message?: string }>;
    fetchProfile: (id: string) => Promise<{ success: boolean; message?: string }>;
    loginWithLinkedIn: (code: string, state?: string) => Promise<{ success: boolean; message?: string }>;
    loginWithGoogle: (code: string, state?: string) => Promise<{ success: boolean; message?: string }>;
    loginWithToken: (token: string) => Promise<{ success: boolean; message?: string }>;

    updateProfile: (data: { name?: string; phone?: string; linkedinUrl?: string }) => Promise<{ success: boolean; message?: string }>;
    requestForgotPassword: (email: string) => Promise<{ success: boolean; message?: string }>;
    verifyResetOtp: (email: string, otp: string) => Promise<{ success: boolean; message?: string }>;
    resetPassword: (email: string, otp: string, newPassword: string) => Promise<{ success: boolean; message?: string }>;
    logout: () => void;
}

const TOKEN_KEY = process.env.NEXT_PUBLIC_AUTH_TOKEN_KEY ?? 'oit_auth_token';

export function isJwtExpired(token: string): boolean {
    try {
        const parts = token.split('.');
        if (parts.length !== 3) return true;
        
        let payloadStr = '';
        if (typeof window !== 'undefined') {
            payloadStr = window.atob(parts[1]);
        } else {
            payloadStr = Buffer.from(parts[1], 'base64').toString('binary');
        }
        
        const payload = JSON.parse(payloadStr);
        if (!payload.exp) return false;
        return Date.now() >= payload.exp * 1000;
    } catch {
        return true;
    }
}

const setAuthToken = (token: string) => {
    if (typeof window !== 'undefined') {
        localStorage.setItem(TOKEN_KEY, token);
        // Encode so JWT characters never break cookie parsing (middleware auth)
        document.cookie = `${TOKEN_KEY}=${encodeURIComponent(token)}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
    }
};

const removeAuthToken = () => {
    if (typeof window !== 'undefined') {
        localStorage.removeItem(TOKEN_KEY);
        document.cookie = `${TOKEN_KEY}=; path=/; max-age=0; SameSite=Lax`;
    }
};

/** Sync-write zustand persist so a hard navigation right after login still sees `user`. */
function flushPersistedUser(user: UserResponse | null) {
    if (typeof window === 'undefined') return;
    try {
        const storageKey = 'oit_auth_storage';
        let parsed: { state?: Record<string, unknown>; version?: number } = {};
        try {
            parsed = JSON.parse(localStorage.getItem(storageKey) || '{}') || {};
        } catch {
            parsed = {};
        }
        localStorage.setItem(
            storageKey,
            JSON.stringify({
                ...parsed,
                state: { ...(parsed.state || {}), user },
                version: parsed.version ?? 0,
            })
        );
    } catch {
        // ignore storage failures
    }
}


export const useAuthStore = create<AuthState>()(
    persist(
        (set) => ({
            user: null,
            isLoading: false,
            error: null,
            hasHydrated: false,
            setHasHydrated: (value: boolean) => set({ hasHydrated: value }),

    register: async (data: RegisterUserData) => {
        set({ isLoading: true, error: null });
        try {
            const response = await registerUser(data);
            if (response.success && response.data) {
                const { user, token } = response.data;
                setAuthToken(token);
                set({ user: user, isLoading: false });
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Registration failed');
        } catch (error: any) {
            let message = 'An unexpected error occurred during registration';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    login: async (data: LoginUserData) => {
        set({ isLoading: true, error: null });
        try {
            const response = await loginUser(data);
            if (response.success && response.data) {
                const { user, token } = response.data;
                setAuthToken(token);
                set({ user: user, isLoading: false });
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Login failed');
        } catch (error: any) {
            let message = 'An unexpected error occurred during login';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    loginAdmin: async (data: LoginUserData) => {
        set({ isLoading: true, error: null });
        
        try {
            const response = await loginAdmin(data);
            if (response.success && response.data) {
                const { user, token } = response.data;
                setAuthToken(token);
                set({ user: user, isLoading: false, hasHydrated: true });
                flushPersistedUser(user);
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Admin login failed');
        } catch (error: any) {
            let message = 'An unexpected error occurred during admin login';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    fetchProfile: async (id: string) => {
        set({ isLoading: true, error: null });
        try {
            const response = await fetchUserProfile(id);
            if (response.success && response.data) {
                set({ user: response.data.user, isLoading: false });
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Failed to fetch profile');
        } catch (error: any) {
            let message = 'An unexpected error occurred while fetching profile';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },
    
    loginWithLinkedIn: async (code: string, state?: string) => {
        set({ isLoading: true, error: null });
        try {
            const response = await loginLinkedIn(code, state);
            if (response.success && response.data) {
                const { user, token } = response.data;
                setAuthToken(token);
                set({ user: user, isLoading: false });
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'LinkedIn login failed');
        } catch (error: any) {
            let message = 'An unexpected error occurred during LinkedIn login';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    loginWithGoogle: async (code: string, state?: string) => {
        set({ isLoading: true, error: null });
        try {
            const response = await loginGoogle(code, state);
            if (response.success && response.data) {
                const { user, token } = response.data;
                setAuthToken(token);
                set({ user: user, isLoading: false });
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Google login failed');
        } catch (error: any) {
            let message = 'An unexpected error occurred during Google login';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    loginWithToken: async (token: string) => {
        set({ isLoading: true, error: null });
        try {
            setAuthToken(token);
            const response = await fetchCurrentUser({ skipUnauthorizedHandler: true });
            if (response.success && response.data) {
                const user = (response.data as any).user || response.data;
                set({ user: user, isLoading: false, hasHydrated: true });
                flushPersistedUser(user);
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Failed to fetch profile with token');
        } catch (error: any) {
            const isUnauthorized =
                axios.isAxiosError(error) && error.response?.status === 401;
            // Only wipe the session on a confirmed 401 — keep token on network blips
            if (isUnauthorized) {
                removeAuthToken();
                set({ user: null, error: null, isLoading: false });
            } else {
                set({ isLoading: false });
            }
            let message = 'An unexpected error occurred during token login';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            if (isUnauthorized) {
                set({ error: message });
            }
            return { success: false, message };
        }
    },

    updateProfile: async (data: { name?: string; phone?: string; linkedinUrl?: string }) => {
        set({ isLoading: true, error: null });
        try {
            const response = await updateUserProfile(data);
            if (response.success && response.data) {
                const user = (response.data as any).user || response.data;
                set({ user: user, isLoading: false });
                return { success: true, message: response.message };
            }
            throw new Error(response.message || 'Profile update failed');
        } catch (error: any) {
            let message = 'An unexpected error occurred during profile update';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    requestForgotPassword: async (email: string) => {
        set({ isLoading: true, error: null });
        try {
            const response = await requestForgotPassword(email);
            set({ isLoading: false });
            return { success: true, message: (response as any)?.data?.message || response.message };
        } catch (error: any) {
            let message = 'Failed to request password reset';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    verifyResetOtp: async (email: string, otp: string) => {
        set({ isLoading: true, error: null });
        try {
            const response = await verifyResetOtp(email, otp);
            set({ isLoading: false });
            return { success: true, message: (response as any)?.data?.message || response.message };
        } catch (error: any) {
            let message = 'Invalid or expired OTP code';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    resetPassword: async (email: string, otp: string, newPassword: string) => {
        set({ isLoading: true, error: null });
        try {
            const response = await resetPassword(email, otp, newPassword);
            set({ isLoading: false });
            return { success: true, message: (response as any)?.data?.message || response.message };
        } catch (error: any) {
            let message = 'Failed to reset password';
            if (axios.isAxiosError(error) && error.response) {
                message = error.response.data?.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            set({ error: message, isLoading: false });
            return { success: false, message };
        }
    },

    logout: () => {
        removeAuthToken();
        set({ user: null, error: null });
        // Sync-clear persist so a quick hop to the public site cannot revive the old user
        flushPersistedUser(null);
        // Drop visitor chat identity so a prior admin session never becomes the "visitor"
        if (typeof window !== 'undefined') {
            try {
                sessionStorage.removeItem('oit_chat_session_id');
            } catch {
                // ignore
            }
        }
    }
        }),
        {
            name: 'oit_auth_storage',
            partialize: (state) => ({ user: state.user }),
            onRehydrateStorage: () => (state, error) => {
                if (state) {
                    state.setHasHydrated(true);
                } else {
                    // Hydration failed or there was nothing persisted — still unblock consumers.
                    useAuthStore.setState({ hasHydrated: true });
                }
                if (error) {
                    console.error('[auth-store] Failed to rehydrate auth state:', error);
                }
            },
        }
    )
);

if (typeof window !== 'undefined') {
    registerUnauthorizedHandler(() => {
        useAuthStore.getState().logout();
    });
}

