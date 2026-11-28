"use client";

import { useAuthStore } from "@/store/auth-store";
import DashboardOverview from "@/components/admin/DashboardOverview";

export default function AdminDashboardPage() {
    const { user } = useAuthStore();
    return <DashboardOverview userName={user?.name || "Admin"} />;
}
