import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

// Routes that don't require authentication
const publicRoutes = ['/login', '/signup', '/api/auth'];

// Routes that require authentication
const protectedRoutes = ['/board'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Check if the path is a public route
  const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route));

  // Check if the path is a protected route
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route));

  // Get the session token
  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  });

  // If user is on auth pages and is already logged in, redirect to board
  if (isPublicRoute && token && (pathname === '/login' || pathname === '/signup')) {
    return NextResponse.redirect(new URL('/board/demo', request.url));
  }

  // For protected routes, redirect to login if not authenticated
  // But allow anonymous access for backward compatibility (username-only mode)
  // The socket server will create temporary users for anonymous access
  // if (isProtectedRoute && !token) {
  //   const loginUrl = new URL('/login', request.url);
  //   loginUrl.searchParams.set('callbackUrl', pathname);
  //   return NextResponse.redirect(loginUrl);
  // }

  // If accessing root, redirect to board
  if (pathname === '/') {
    return NextResponse.redirect(new URL('/board/demo', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (public folder)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\..*|api/auth).*)',
  ],
};
