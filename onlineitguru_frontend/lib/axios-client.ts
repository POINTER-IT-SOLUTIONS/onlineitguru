import axios from 'axios';


const axiosClient = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
    timeout: 15_000, // 15 s – surfaced from env for visibility
});

axiosClient.interceptors.request.use(
    (config) => {
        const tokenKey = process.env.NEXT_PUBLIC_AUTH_TOKEN_KEY ?? 'oit_auth_token';
        const token =
            typeof window !== 'undefined' ? localStorage.getItem(tokenKey) : null;
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

let onUnauthorized: (() => void) | null = null;

export const registerUnauthorizedHandler = (handler: () => void) => {
    onUnauthorized = handler;
};

axiosClient.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // Callers like loginWithToken handle their own cleanup
            if (error.config?.skipUnauthorizedHandler) {
                return Promise.reject(error);
            }
            console.warn('[axiosClient] 401 Unauthorized – clearing local token and session.');
            if (typeof window !== 'undefined') {
                const tokenKey = process.env.NEXT_PUBLIC_AUTH_TOKEN_KEY ?? 'oit_auth_token';
                localStorage.removeItem(tokenKey);
                document.cookie = `${tokenKey}=; path=/; max-age=0; SameSite=Lax`;
                // Also clear legacy unencoded cookie name if different
                if (tokenKey !== 'oit_auth_token') {
                    document.cookie = `oit_auth_token=; path=/; max-age=0; SameSite=Lax`;
                }
            }
            if (onUnauthorized) {
                onUnauthorized();
            }
        }
        return Promise.reject(error);
    }
);

export default axiosClient;









