"use client";

import { useAuthStore } from "@/store/auth-store";
import { useRouter, usePathname } from "next/navigation";
import { useEffect } from "react";
import { 
    Users, 
    BookOpen, 
    BarChart3, 
    Settings, 
    LayoutDashboard, 
    LogOut,
    Bell,
    Search,
    Tag,
    HelpCircle,
    MessageSquare,
    FileText,
    Layout,
    Grid,
    Globe,
    CreditCard,
    Award
} from "lucide-react";
import { Button } from "@/components/ui/button";
import AuthForm from "@/components/auth/AuthForm";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    const { user, logout } = useAuthStore();
    const router = useRouter();
    const pathname = usePathname();

    const handleLogout = () => {
        logout();
        router.push("/admin");
    };

    const isSuperAdmin = user?.roles.includes("admin");
    const isContentCreator = user?.roles.includes("content_creator");

    // Auto-redirect content creators away from restricted tabs
    useEffect(() => {
        if (isContentCreator) {
            const allowed = ["/admin/blogs", "/admin/tutorials", "/admin/interviews"];
            const isAllowed = allowed.some(p => pathname.startsWith(p));
            if (!isAllowed) {
                router.replace("/admin/blogs");
            }
        }
    }, [isContentCreator, pathname, router]);

    if (!user || (!isSuperAdmin && !isContentCreator)) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <AuthForm type="admin" />
            </div>
        );
    }

    const navItems = [
        { key: "overview", label: "Overview", href: "/admin", icon: LayoutDashboard },
        { key: "courses", label: "Courses", href: "/admin/courses", icon: BookOpen, superAdminOnly: true },
        { key: "course-templates", label: "Course Templates", href: "/admin/course-templates", icon: Layout, superAdminOnly: true },
        { key: "sections", label: "Section Definitions", href: "/admin/sections", icon: Grid, superAdminOnly: true },
        { key: "categories", label: "Categories", href: "/admin/categories", icon: Settings, superAdminOnly: true },
        { key: "upcoming-batch-management", label: "Upcoming Batches", href: "/admin/upcoming-batches", icon: CreditCard, superAdminOnly: true },
        { key: "offers", label: "Offers", href: "/admin/offers", icon: Tag, superAdminOnly: true },
        { key: "trainers", label: "Trainers & Mentors", href: "/admin/trainers", icon: Award, superAdminOnly: true },
        { key: "enquiries", label: "Enquiries", href: "/admin/enquiries", icon: MessageSquare, superAdminOnly: true },
        { key: "interviews", label: "Interviews", href: "/admin/interviews", icon: HelpCircle },
        { key: "reviews", label: "Reviews", href: "/admin/reviews", icon: MessageSquare, superAdminOnly: true },
        // { key: "linkedin-reviews", label: "LinkedIn Reviews", href: "/admin/linkedin-reviews", icon: Globe },
        { key: "blogs", label: "Blogs", href: "/admin/blogs", icon: FileText },
        { key: "tutorials", label: "Tutorials", href: "/admin/tutorials", icon: BookOpen },
        { key: "pages", label: "Pages", href: "/admin/pages", icon: Layout, superAdminOnly: true },
        { key: "seo", label: "SEO Management", href: "/admin/seo", icon: Globe, superAdminOnly: true },
        { key: "users", label: "Users", href: "/admin/users", icon: Users, superAdminOnly: true },
        { key: "payments", label: "Payments", href: "/admin/payments", icon: CreditCard, superAdminOnly: true },
    ];
    

    const isLinkActive = (href: string) => {
        if (href === "/admin") {
            return pathname === "/admin";
        }
        return pathname.startsWith(href);
    };

    const activeItem = navItems.find((item) => isLinkActive(item.href));
    const isRestrictedPath = activeItem?.superAdminOnly && !isSuperAdmin;

    if (isRestrictedPath) {
        return (
            <div className="h-screen bg-slate-50 flex items-center justify-center p-8">
                <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-xl max-w-md text-center space-y-4">
                    <div className="text-red-500 text-3xl font-bold">Access Denied</div>
                    <p className="text-slate-600 text-sm">
                        You do not have permission to view this section. This page is restricted to Super Administrators.
                    </p>
                    <Button onClick={() => router.push("/admin")} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 h-11 rounded-xl shadow-lg shadow-indigo-100 mx-auto block">
                        Go back to Dashboard
                    </Button>
                </div>
            </div>
        );
    }

    const filteredNavItems = navItems.filter((item) => !item.superAdminOnly || isSuperAdmin);

    return (
        <div className="h-screen bg-slate-50 flex overflow-hidden">
            <aside className="w-64 bg-white border-r border-slate-200 hidden md:flex flex-col h-full">
                <div className="p-6 border-b border-slate-200">
                    <div className="flex items-center gap-2 font-bold text-xl uppercase tracking-tighter text-indigo-600">
                        <LayoutDashboard className="h-6 w-6" />
                        <span>Admin Panel</span>
                    </div>
                </div>
                
                <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
                    {filteredNavItems.map((item) => {
                        const Icon = item.icon;
                        const active = isLinkActive(item.href);
                        return (
                            <Button 
                                key={item.key}
                                variant="ghost" 
                                onClick={() => router.push(item.href)}
                                className={`w-full justify-start gap-3 ${active ? 'text-indigo-600 bg-indigo-50 font-bold' : 'text-slate-600 hover:bg-slate-100'}`}
                            >
                                <Icon className="h-4 w-4" />
                                {item.label}
                            </Button>
                        );
                    })}
                    {isSuperAdmin && (
                        <Button variant="ghost" className="w-full justify-start gap-3 text-slate-600 hover:bg-slate-100">
                            <BarChart3 className="h-4 w-4" />
                            Analytics
                        </Button>
                    )}
                </nav>

                <div className="p-4 border-t border-slate-200">
                    <Button 
                        variant="ghost" 
                        onClick={handleLogout}
                        className="w-full justify-start gap-3 text-red-600 hover:bg-red-50 hover:text-red-700"
                    >
                        <LogOut className="h-4 w-4" />
                        Sign Out
                    </Button>
                </div>
            </aside>

            <main className="flex-1 flex flex-col h-screen overflow-hidden">
                <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between flex-shrink-0">
                    <div className="flex items-center gap-4 bg-slate-100 px-3 py-1.5 rounded-lg w-96">
                        <Search className="h-4 w-4 text-slate-400" />
                        <input 
                            type="text" 
                            placeholder="Search everything..." 
                            className="bg-transparent border-none outline-none text-sm w-full"
                        />
                    </div>
                    
                    <div className="flex items-center gap-4">
                        <Button variant="outline" size="icon" className="rounded-full relative">
                            <Bell className="h-4 w-4" />
                            <span className="absolute top-0 right-0 h-2 w-2 bg-red-500 rounded-full border-2 border-white"></span>
                        </Button>
                        <div className="h-8 w-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-bold">
                            {user?.name?.[0] || "A"}
                        </div>
                    </div>
                </header>

                <div className="flex-1 overflow-auto p-8">
                    {children}
                </div>
            </main>
        </div>
    );
}
