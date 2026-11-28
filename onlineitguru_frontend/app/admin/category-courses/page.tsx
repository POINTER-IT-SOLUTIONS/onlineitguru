"use client";

import CategoryCourses from "@/components/admin/CategoryCourses";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

function CategoryCoursesContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const slug = searchParams.get("slug") || "";
    const title = searchParams.get("title") || "";

    if (!slug) {
        router.replace("/admin/categories");
        return null;
    }

    return (
        <CategoryCourses 
            categorySlug={slug}
            categoryTitle={title}
            onBack={() => router.push("/admin/categories")}
            onViewSections={(id, courseTitle) => {
                const backUrl = `/admin/category-courses?slug=${slug}&title=${encodeURIComponent(title)}`;
                router.push(`/admin/course-sections?id=${id}&title=${encodeURIComponent(courseTitle)}&backUrl=${encodeURIComponent(backUrl)}`);
            }}
        />
    );
}

export default function AdminCategoryCoursesPage() {
    return (
        <Suspense fallback={<div className="p-8">Loading category courses...</div>}>
            <CategoryCoursesContent />
        </Suspense>
    );
}
