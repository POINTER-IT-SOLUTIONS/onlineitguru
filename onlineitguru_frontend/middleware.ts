import { NextRequest, NextResponse } from 'next/server';


const PROTECTED_PATHS = [
    '/dashboard',
    '/profile',
    '/my-courses',
    '/settings',
    '/admin',
];


const AUTH_PATHS = [
    '/login',
    '/signup',
    '/admin-login',
];
function isJwtExpired(token: string): boolean {
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        if (!payload.exp) return false;
        return Date.now() >= payload.exp * 1000;
    } catch {
        return true;
    }
}
const TOKEN_KEY = process.env.NEXT_PUBLIC_AUTH_TOKEN_KEY ?? 'oit_auth_token';

function normalizeToken(raw: string | null | undefined): string | null {
    if (!raw || raw === 'undefined' || raw === 'null') return null;
    let token = raw;
    try {
        token = decodeURIComponent(raw);
    } catch {
        // already plain
    }
    if (isJwtExpired(token)) return null;
    return token;
}

function getToken(req: NextRequest): string | null {
    const cookieToken = normalizeToken(req.cookies.get(TOKEN_KEY)?.value);
    if (cookieToken) return cookieToken;

    // Fallback for older cookies written before env key / encoding changes
    if (TOKEN_KEY !== 'oit_auth_token') {
        const legacy = normalizeToken(req.cookies.get('oit_auth_token')?.value);
        if (legacy) return legacy;
    }

    const authHeader = req.headers.get('authorization') ?? '';
    if (authHeader.startsWith('Bearer ')) {
        return normalizeToken(authHeader.slice(7));
    }

    return null;
}

export function middleware(req: NextRequest) {
    const { pathname } = req.nextUrl;
    const token = getToken(req);
    const isAuthenticated = Boolean(token);

    const isProtected = PROTECTED_PATHS.some(
        (p) => pathname === p || pathname.startsWith(p + '/')
    );

    if (isProtected && !isAuthenticated) {
        const loginUrl = req.nextUrl.clone();
        loginUrl.pathname = pathname.startsWith('/admin') ? '/admin-login' : '/login';
        loginUrl.searchParams.set('next', pathname);
        return NextResponse.redirect(loginUrl);
    }

    const isAuthRoute = AUTH_PATHS.some(
        (p) => pathname === p || pathname.startsWith(p + '/')
    );

    if (isAuthRoute && isAuthenticated) {
        const homeUrl = req.nextUrl.clone();
        // Admins landing on /admin-login should go to CRM, not the public home page
        homeUrl.pathname = pathname.startsWith('/admin-login')
            ? (req.nextUrl.searchParams.get('next') || '/admin')
            : '/';
        homeUrl.search = '';
        return NextResponse.redirect(homeUrl);
    }

    return NextResponse.next();
}
export const config = {
    matcher: [
 
        '/((?!_next/static|_next/image|favicon.ico|api|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|xml)$).*)',
    ],
};
