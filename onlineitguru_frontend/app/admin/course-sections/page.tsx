"use client";

import CourseSections from "@/components/admin/CourseSections";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

function CourseSectionsContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const courseId = searchParams.get("id") || "";
    const courseTitle = searchParams.get("title") || "";
    const backUrl = searchParams.get("backUrl") || "/admin/courses";

    if (!courseId) {
        router.replace("/admin/courses");
        return null;
    }

    return (
        <CourseSections 
            courseId={courseId}
            courseTitle={courseTitle}
            onBack={() => router.push(backUrl)}
        />
    );
}

export default function AdminCourseSectionsPage() {
    return (
        <Suspense fallback={<div className="p-8">Loading course sections...</div>}>
            <CourseSectionsContent />
        </Suspense>
    );
}
