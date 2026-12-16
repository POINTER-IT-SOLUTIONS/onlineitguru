"use client";

import { Plus, Loader2, Users, ChevronLeft, ChevronRight, Calendar, Edit, Trash2, ArrowLeft, Search, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
    Table, 
    TableBody, 
    TableCell, 
    TableHead, 
    TableHeader, 
    TableRow 
} from "@/components/ui/table";
import { useAdminStore } from "@/store/adminStore";
import { useEffect, useState, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function UserManagement() {
    const { adminUsers, usersPagination, fetchUsersList, createUserItem, updateUserItem, deleteUserItem, isLoading } = useAdminStore();
    
    const [viewState, setViewState] = useState<'list' | 'create' | 'edit'>('list');
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<any>(null);
    const [isSaving, setIsSaving] = useState(false);

    const [formData, setFormData] = useState({
        name: "",
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        phone: "",
        avatar: "",
        status: "active",
        role: "user"
    });

    const [searchQuery, setSearchQuery] = useState("");
    const [selectedRole, setSelectedRole] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [page, setPage] = useState(1);
    const PAGE_LIMIT = 15;

    // Debounce search query
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchQuery);
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    useEffect(() => {
        fetchUsersList(page, PAGE_LIMIT, debouncedSearch);
    }, [fetchUsersList, page, debouncedSearch]);

    const handlePageChange = (newPage: number) => {
        if (newPage < 1) return;
        setPage(newPage);
    };

    // Client-side filtering by name, email, role & sorting newest dates first
    const filteredUsers = useMemo(() => {
        const q = debouncedSearch.trim().toLowerCase();
        const list = adminUsers.filter((u) => {
            const matchesQuery = !q || (u.email || '').toLowerCase().includes(q) || (u.name || '').toLowerCase().includes(q);
            const userRole = (u.role || (u.roles && u.roles.length > 0 ? u.roles[0] : "")).toLowerCase();
            const matchesRole = !selectedRole || userRole === selectedRole.toLowerCase();
            return matchesQuery && matchesRole;
        });

        return [...list].sort((a: any, b: any) => {
            const timeA = a.createdAt ? new Date(a.createdAt).getTime() : (a.updatedAt ? new Date(a.updatedAt).getTime() : (Number(a.id) || 0));
            const timeB = b.createdAt ? new Date(b.createdAt).getTime() : (b.updatedAt ? new Date(b.updatedAt).getTime() : (Number(b.id) || 0));
            return timeB - timeA;
        });
    }, [adminUsers, debouncedSearch, selectedRole]);

    // Client-side pagination (strictly max 15 records per page)
    const totalRecords = useMemo(() => {
        return Math.max(filteredUsers.length, usersPagination?.total || 0);
    }, [filteredUsers.length, usersPagination?.total]);

    const totalPagesNum = useMemo(() => {
        return Math.max(1, Math.ceil(filteredUsers.length / PAGE_LIMIT));
    }, [filteredUsers.length, PAGE_LIMIT]);

    const currentPageNum = useMemo(() => {
        return Math.min(Math.max(1, page), totalPagesNum);
    }, [page, totalPagesNum]);

    const paginatedUsers = useMemo(() => {
        const startIndex = (currentPageNum - 1) * PAGE_LIMIT;
        return filteredUsers.slice(startIndex, startIndex + PAGE_LIMIT);
    }, [filteredUsers, currentPageNum, PAGE_LIMIT]);


    const handleOpenCreate = () => {
        setFormData({ 
            name: "", firstName: "", lastName: "", email: "", password: "", phone: "", avatar: "", status: "active", role: "user" 
        });
        setViewState('create');
        setIsFormOpen(true);
    };

    const handleOpenEdit = (user: any) => {
        setSelectedUser(user);
        setFormData({
            name: user.name || "",
            firstName: user.firstName || "",
            lastName: user.lastName || "",
            email: user.email || "",
            password: "", // Leave empty when editing to not change unless provided
            phone: user.phone || "",
            avatar: user.avatar || "",
            status: user.status || "active",
            role: user.role || (user.roles && user.roles.length > 0 ? user.roles[0] : "user")
        });
        setViewState('edit');
        setIsFormOpen(true);
    };

    const handleOpenDelete = (user: any) => {
        setSelectedUser(user);
        setIsDeleteModalOpen(true);
    };

    const handleCloseForm = () => {
        setIsFormOpen(false);
        setViewState('list');
    };

    const handleCreate = async () => {
        setIsSaving(true);
        const payload = { ...formData };
        if (!payload.avatar?.trim()) {
            delete (payload as any).avatar;
        }
        const res = await createUserItem(payload);
        setIsSaving(false);
        if (res.success) {
            handleCloseForm();
            setPage(1);
            fetchUsersList(1, PAGE_LIMIT);
        } else {
            alert(res.message);
        }
    };

    const handleEdit = async () => {
        if (!selectedUser) return;
        setIsSaving(true);
        // Exclude password if empty
        const updateData = { ...formData };
        if (!updateData.password) {
            delete (updateData as any).password;
        }
        if (!updateData.avatar?.trim()) {
            (updateData as any).avatar = null;
        }
        const res = await updateUserItem(selectedUser.id, updateData);
        setIsSaving(false);
        if (res.success) {
            handleCloseForm();
            fetchUsersList(page, PAGE_LIMIT);
        } else {
            alert(res.message);
        }
    };

    const handleDelete = async () => {
        if (!selectedUser) return;
        setIsSaving(true);
        const res = await deleteUserItem(selectedUser.id);
        setIsSaving(false);
        if (res.success) {
            setIsDeleteModalOpen(false);
            fetchUsersList(page, PAGE_LIMIT);
        } else {
            alert(res.message);
        }
    };



    return (
        <div className="space-y-8 w-full min-w-0">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">User Management</h1>
                    <p className="text-slate-500">Manage system users, roles, and access.</p>
                </div>
                <Button onClick={handleOpenCreate} className="bg-indigo-600 hover:bg-indigo-700 gap-2">
                    <Plus className="h-4 w-4" />
                    New User
                </Button>
            </div>

            {/* Live Filter Controls */}
            <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg w-full sm:max-w-md focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500 focus-within:bg-white transition-all">
                    <Search className="h-4 w-4 text-slate-400 shrink-0" />
                    <input 
                        type="text" 
                        placeholder="Search by name or email..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="bg-transparent border-none outline-none text-xs w-full text-slate-700 placeholder:text-slate-400"
                    />
                    {searchQuery && (
                        <button onClick={() => setSearchQuery("")} className="text-slate-400 hover:text-slate-600">
                            <X className="h-3.5 w-3.5" />
                        </button>
                    )}
                </div>

                <div className="flex gap-3 w-full sm:w-auto">
                    <select 
                        value={selectedRole} 
                        onChange={(e) => setSelectedRole(e.target.value)}
                        className="h-10 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 w-full sm:w-48 font-medium text-slate-700 cursor-pointer"
                    >
                        <option value="">All Roles</option>
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                        <option value="instructor">Instructor</option>
                    </select>
                </div>
            </div>

            <Card className="border-none shadow-sm w-full overflow-hidden">
                <CardHeader>
                    <div>
                        <CardTitle>All Users</CardTitle>
                        <CardDescription>A complete list of registered users on the platform.</CardDescription>
                    </div>
                </CardHeader>

                <CardContent className="overflow-x-auto">
                    {isLoading && !isSaving ? (
                        <div className="flex justify-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                        </div>
                    ) : (
                        <>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>User Details</TableHead>
                                        <TableHead>Role</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Joined Date</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {paginatedUsers.map((item) => (
                                        <TableRow key={item.id}>
                                            <TableCell>
                                                <div className="flex items-center gap-3">
                                                    <div className="bg-indigo-100 h-10 w-10 flex items-center justify-center rounded-full text-indigo-700 font-bold uppercase flex-shrink-0">
                                                        {item.name ? item.name.charAt(0) : (item.email ? item.email.charAt(0).toUpperCase() : 'U')}
                                                    </div>
                                                    <div>
                                                        <div className="font-bold text-slate-900">{item.name || 'N/A'}</div>
                                                        <div className="text-sm text-slate-500">{item.email}</div>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className="capitalize bg-slate-50">
                                                    {item.role || (item.roles && item.roles.length > 0 ? item.roles[0] : "User")}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={item.status === 'active' ? 'default' : 'secondary'} className={item.status === 'active' ? 'bg-green-100 text-green-800 hover:bg-green-100' : ''}>
                                                    {item.status || 'Active'}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2 text-slate-500 text-sm">
                                                    <Calendar className="h-3 w-3" />
                                                    {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : '-'}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right flex items-center justify-end gap-2 h-[72px]">
                                                <Button onClick={() => handleOpenEdit(item)} variant="ghost" size="sm" className="text-indigo-600">
                                                    <Edit className="h-4 w-4" />
                                                </Button>
                                                <Button onClick={() => handleOpenDelete(item)} variant="ghost" size="sm" className="text-red-600 hover:text-red-700 hover:bg-red-50">
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    {filteredUsers.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={5} className="text-center py-12 text-slate-500">
                                                {debouncedSearch ? `No users matching "${debouncedSearch}" found.` : "No users found."}
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>

                            {/* Pagination Controls */}
                            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 pt-6 border-t border-slate-100">
                                <p className="text-sm text-slate-500">
                                    Showing <span className="font-bold text-slate-900">{paginatedUsers.length > 0 ? (currentPageNum - 1) * PAGE_LIMIT + 1 : 0}</span> to <span className="font-bold text-slate-900">{Math.min(currentPageNum * PAGE_LIMIT, filteredUsers.length)}</span> of <span className="font-bold text-slate-900">{filteredUsers.length}</span> users (Page <span className="font-bold text-slate-900">{currentPageNum}</span> of <span className="font-bold text-slate-900">{totalPagesNum}</span>)
                                </p>
                                <div className="flex gap-2">
                                    <Button 
                                        variant="outline" 
                                        size="sm" 
                                        onClick={() => handlePageChange(currentPageNum - 1)}
                                        disabled={currentPageNum <= 1}
                                    >
                                        <ChevronLeft className="h-4 w-4 mr-1" /> Previous
                                    </Button>
                                    <Button 
                                        variant="outline" 
                                        size="sm" 
                                        onClick={() => handlePageChange(currentPageNum + 1)}
                                        disabled={currentPageNum >= totalPagesNum}
                                    >
                                        Next <ChevronRight className="h-4 w-4 ml-1" />
                                    </Button>
                                </div>
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>

            {/* Create/Edit Modal Dialog */}
            <Dialog open={isFormOpen} onOpenChange={(open) => { if(!open) handleCloseForm(); }}>
                <DialogContent className="!max-w-none w-3/4 h-[92vh] max-h-[92vh] overflow-hidden flex flex-col rounded-2xl">
                    <DialogHeader className="flex-shrink-0">
                        <DialogTitle className="text-xl font-bold text-slate-900">
                            {viewState === 'create' ? 'Create New User' : 'Edit User'}
                        </DialogTitle>
                        <DialogDescription className="text-slate-500 text-xs">
                            {viewState === 'create' ? 'Add a new member to the platform.' : 'Modify existing user details.'}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="flex-1 overflow-auto py-4 space-y-6">
                        <div className="grid md:grid-cols-2 gap-6">
                            <div className="grid gap-2 col-span-2">
                                <Label htmlFor="name" className="font-semibold text-slate-700">Display Name</Label>
                                <Input id="name" className="h-11" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} placeholder="e.g. Rahul Kumar" />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="firstName" className="font-semibold text-slate-700">First Name</Label>
                                <Input id="firstName" className="h-11" value={formData.firstName} onChange={(e) => setFormData({...formData, firstName: e.target.value})} placeholder="e.g. Rahul" />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="lastName" className="font-semibold text-slate-700">Last Name</Label>
                                <Input id="lastName" className="h-11" value={formData.lastName} onChange={(e) => setFormData({...formData, lastName: e.target.value})} placeholder="e.g. Kumar" />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="email" className="font-semibold text-slate-700">Email Address</Label>
                                <Input id="email" type="email" className="h-11" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} placeholder="rahul@example.com" />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="phone" className="font-semibold text-slate-700">Phone Number</Label>
                                <Input id="phone" className="h-11" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} placeholder="9876543210" />
                            </div>
                            <div className="grid gap-2 sm:col-span-2">
                                <Label htmlFor="avatar" className="font-semibold text-slate-700">Profile Picture URL</Label>
                                <Input
                                    id="avatar"
                                    className="h-11"
                                    value={formData.avatar}
                                    onChange={(e) => setFormData({ ...formData, avatar: e.target.value })}
                                    placeholder="https://... (shown in Live Chat header)"
                                />
                                {formData.avatar ? (
                                    <div className="flex items-center gap-2 pt-1">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={formData.avatar}
                                            alt="Avatar preview"
                                            className="h-10 w-10 rounded-full object-cover border border-slate-200"
                                        />
                                        <span className="text-xs text-slate-500">Preview</span>
                                    </div>
                                ) : null}
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="password" className="font-semibold text-slate-700">Password</Label>
                                <Input id="password" type="password" className="h-11" value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} placeholder={viewState === 'edit' ? "Leave empty to keep unchanged" : "••••••••"} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="role" className="font-semibold text-slate-700">Role</Label>
                                <select 
                                    id="role" 
                                    className="h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                    value={formData.role} 
                                    onChange={(e) => setFormData({...formData, role: e.target.value})}
                                >
                                    <option value="user">User</option>
                                    <option value="admin">Admin</option>
                                    <option value="content_creator">Content Creator</option>
                                    <option value="instructor">Instructor</option>
                                </select>
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="status" className="font-semibold text-slate-700">Status</Label>
                                <select 
                                    id="status" 
                                    className="h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                    value={formData.status} 
                                    onChange={(e) => setFormData({...formData, status: e.target.value})}
                                >
                                    <option value="active">Active</option>
                                    <option value="inactive">Inactive</option>
                                    <option value="suspended">Suspended</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    <div className="flex-shrink-0 pt-4 border-t border-slate-100 flex justify-end gap-3">
                        <Button variant="outline" size="lg" onClick={handleCloseForm}>Cancel</Button>
                        <Button size="lg" onClick={viewState === 'create' ? handleCreate : handleEdit} disabled={isSaving} className="bg-indigo-600 hover:bg-indigo-700 min-w-[140px]">
                            {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                            {viewState === 'create' ? 'Create User' : 'Save Changes'}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete User</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete <span className="font-bold text-slate-900">{selectedUser?.name}</span>? This action cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="mt-4">
                        <Button variant="outline" onClick={() => setIsDeleteModalOpen(false)}>Cancel</Button>
                        <Button onClick={handleDelete} disabled={isSaving} className="bg-red-600 hover:bg-red-700 text-white">
                            {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                            Delete
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
