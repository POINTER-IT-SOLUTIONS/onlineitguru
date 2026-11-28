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
function getToken(req: NextRequest): string | null {
    const cookieToken = req.cookies.get('oit_auth_token')?.value;
    if (cookieToken && cookieToken !== 'undefined' && cookieToken !== 'null') {
        if (isJwtExpired(cookieToken)) {
            return null;
        }
        return cookieToken;
    }

    const authHeader = req.headers.get('authorization') ?? '';
    if (authHeader.startsWith('Bearer ')) {
        const token = authHeader.slice(7);
        if (token && token !== 'undefined' && token !== 'null') {
            if (isJwtExpired(token)) {
                return null;
            }
            return token;
        }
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
        homeUrl.pathname = '/';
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
