"use client";

import CourseManagement from "@/components/admin/CourseManagement";
import { useRouter } from "next/navigation";

export default function AdminCoursesPage() {
    const router = useRouter();
    return (
        <CourseManagement 
            onViewSections={(id, title) => {
                router.push(`/admin/course-sections?id=${id}&title=${encodeURIComponent(title)}`);
            }}
        />
    );
}
