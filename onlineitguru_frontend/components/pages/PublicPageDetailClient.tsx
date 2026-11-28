"use client";

import { useEffect } from "react";
import { useHomeStore, PublicPage } from "@/store/homeStore";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";

interface Props {
  slug: string;
  initialPages: PublicPage[];
}

export default function PublicPageDetailClient({ slug, initialPages }: Props) {
  const router = useRouter();
  const fetchPublicPages = useHomeStore((s) => s.fetchPublicPages);
  const publicPages = useHomeStore((s) => s.publicPages);
  const loading = useHomeStore((s) => s.loading.publicPages);

  useEffect(() => {
    if (initialPages && initialPages.length > 0) {
      useHomeStore.setState({ publicPages: initialPages });
    } else if (publicPages.length === 0) {
      fetchPublicPages();
    }
  }, [initialPages]);

  // Cross-tab auto-refresh when admin modifies public pages
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'onlineitguru_cache_bust') {
        fetchPublicPages();
        router.refresh();
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [router, fetchPublicPages]);

  const activePages = initialPages && initialPages.length > 0 ? initialPages : publicPages;
  const page = activePages.find((p) => p.slug === slug);

  if (loading && !page) {
    return (
      <div className="min-h-screen pt-24 pb-16 bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  if (!page && !loading) {
    return (
      <div className="min-h-screen pt-24 pb-16 bg-gray-50 flex items-center justify-center flex-col gap-4">
        <h1 className="text-2xl font-bold text-gray-800">Page Not Found</h1>
        <Link href="/" className="text-purple-600 font-semibold hover:underline">Return to Home</Link>
      </div>
    );
  }

  if (!page) return null;

  return (
    <main className="min-h-screen pt-20 sm:pt-24 pb-12 sm:pb-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="bg-white rounded-2xl sm:rounded-3xl shadow-sm border border-gray-100 p-4 sm:p-8 md:p-12 w-full max-w-full overflow-hidden">
          <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-gray-400 mb-6 sm:mb-8 flex-wrap">
            <Link href="/" className="hover:text-purple-600 transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-gray-400 shrink-0" />
            <span className="text-gray-900 font-medium truncate max-w-[200px] sm:max-w-none">{page.title}</span>
          </div>

          <h1 className="text-3xl md:text-5xl font-bold text-gray-900 mb-6 sm:mb-10 font-inter leading-tight border-b border-gray-100 pb-4 sm:pb-6 break-words">
            {page.title}
          </h1>

          <div
            className="prose prose-base sm:prose-lg max-w-none break-words [overflow-wrap:anywhere] prose-headings:font-bold prose-headings:text-gray-900 prose-headings:break-words prose-headings:leading-snug prose-h1:text-2xl sm:prose-h1:text-3xl md:prose-h1:text-4xl prose-h2:text-xl sm:prose-h2:text-2xl md:prose-h2:text-3xl prose-h3:text-lg sm:prose-h3:text-xl md:prose-h3:text-2xl prose-p:text-gray-600 prose-p:leading-relaxed prose-a:text-purple-600 prose-a:break-all sm:prose-a:break-words prose-li:marker:text-purple-600 prose-ul:space-y-2 prose-strong:text-gray-900 [&_h1]:text-2xl sm:[&_h1]:text-3xl md:[&_h1]:text-4xl [&_h1]:font-bold [&_h1]:leading-tight [&_h1]:break-words [&_h2]:text-xl sm:[&_h2]:text-2xl md:[&_h2]:text-3xl [&_h2]:font-bold [&_h2]:leading-snug [&_h2]:break-words [&_h3]:text-lg sm:[&_h3]:text-xl md:[&_h3]:text-2xl [&_h3]:font-bold [&_h3]:leading-snug [&_h3]:break-words [&_table]:block [&_table]:overflow-x-auto [&_table]:max-w-full [&_pre]:overflow-x-auto [&_pre]:max-w-full [&_img]:max-w-full [&_img]:h-auto [&_*]:max-w-full"
            dangerouslySetInnerHTML={{ __html: page.content }}
          />
        </div>
      </div>
    </main>
  );
}
