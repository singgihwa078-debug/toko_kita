import axios, { AxiosError } from 'axios';

export const TOKEN_KEY = 'nexastore_token';

const api = axios.create({
    baseURL: '/api/v1',
    headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
    },
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem(TOKEN_KEY);

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
        if (error.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
            localStorage.removeItem(TOKEN_KEY);
            window.dispatchEvent(new Event('nexastore:unauthorized'));
        }

        return Promise.reject(error);
    },
);

interface LaravelErrorBody {
    message?: string;
    errors?: Record<string, string[]>;
}

export function getErrorMessage(error: unknown): string {
    if (axios.isAxiosError(error)) {
        const body = error.response?.data as LaravelErrorBody | undefined;

        if (body?.errors) {
            const first = Object.values(body.errors)[0];

            if (first?.[0]) {
                return first[0];
            }
        }

        if (body?.message) {
            return body.message;
        }

        if (error.code === 'ERR_NETWORK') {
            return 'Tidak dapat terhubung ke server. Pastikan backend Laravel berjalan.';
        }
    }

    if (error instanceof Error) {
        return error.message;
    }

    return 'Terjadi kesalahan. Silakan coba lagi.';
}

export function getFieldErrors(error: unknown): Record<string, string> {
    if (axios.isAxiosError(error)) {
        const body = error.response?.data as LaravelErrorBody | undefined;

        if (body?.errors) {
            return Object.fromEntries(
                Object.entries(body.errors).map(([key, messages]) => [key, messages[0]]),
            );
        }
    }

    return {};
}

export default api;
