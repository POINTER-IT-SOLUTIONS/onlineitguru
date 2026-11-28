"use client";

import CategoryManagement from "@/components/admin/CategoryManagement";
import { useRouter } from "next/navigation";

export default function AdminCategoriesPage() {
    const router = useRouter();
    return (
        <CategoryManagement 
            onViewCourses={(slug, title) => {
                router.push(`/admin/category-courses?slug=${slug}&title=${encodeURIComponent(title)}`);
            }}
        />
    );
}
