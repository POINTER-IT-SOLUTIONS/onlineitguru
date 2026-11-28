"use client";

import { Loader2, CreditCard, ChevronLeft, ChevronRight, Calendar, Info, RefreshCw, ChevronDown, ChevronUp, AlertCircle, CheckCircle2, XCircle, Code, Search } from "lucide-react";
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
import { useEffect, useState, Fragment } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fetchAdminPaymentById } from "@/lib/admin-api";

const getAmount = (item: any) => {
    if (!item) return 0;
    if (item.amount !== undefined && item.amount !== null) return Number(item.amount);
    if (item.paymentData) {
        try {
            const parsed = typeof item.paymentData === 'string' ? JSON.parse(item.paymentData) : item.paymentData;
            return Number(parsed.amount || parsed.price || 0);
        } catch {
            return 0;
        }
    }
    return 0;
};

const getGateway = (item: any) => {
    if (!item) return "ICICI";
    if (item.gateway) return item.gateway.toUpperCase();
    if (item.paymentResponse) {
        try {
            const parsed = typeof item.paymentResponse === 'string' ? JSON.parse(item.paymentResponse) : item.paymentResponse;
            return (parsed.gateway || "ICICI").toUpperCase();
        } catch {
            return "ICICI";
        }
    }
    return "ICICI";
};

const getPayerName = (item: any) => {
    if (!item) return "Guest Payer";
    if (item.customerName) return item.customerName;
    if (item.userName) return item.userName;
    if (item.name) return item.name;
    if (item.paymentData) {
        try {
            const parsed = typeof item.paymentData === 'string' ? JSON.parse(item.paymentData) : item.paymentData;
            return parsed.name || parsed.userName || parsed.customerName || parsed.customer_name || "Guest Payer";
        } catch {
            // ignore
        }
    }
    return "Guest Payer";
};

export default function PaymentManagement() {
    const { adminPayments, paymentsPagination, fetchPaymentsList, isLoading, error } = useAdminStore();
    const [selectedPayment, setSelectedPayment] = useState<any>(null);
    const [isDetailLoading, setIsDetailLoading] = useState(false);
    const [isDetailOpen, setIsDetailOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [expandedPaymentId, setExpandedPaymentId] = useState<string | null>(null);
    const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'pending' | 'failed'>('all');
    const [paymentType, setPaymentType] = useState<'gateway' | 'pending'>('gateway');

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchPaymentsList(1, 10, searchQuery, statusFilter, paymentType);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchQuery, statusFilter, paymentType, fetchPaymentsList]);

    const handlePageChange = (newPage: number) => {
        fetchPaymentsList(newPage, 10, searchQuery, statusFilter, paymentType);
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        fetchPaymentsList(1, 10, searchQuery, statusFilter, paymentType);
    };

    const handleRefresh = () => {
        fetchPaymentsList(paymentsPagination?.page || 1, 10, searchQuery, statusFilter, paymentType);
    };

    const handleOpenDetail = async (payment: any) => {
        setSelectedPayment(payment);
        setIsDetailOpen(true);
        if (paymentType === 'gateway' && payment?.id) {
            setIsDetailLoading(true);
            try {
                const res = await fetchAdminPaymentById(payment.id);
                if (res && res.success && res.data) {
                    setSelectedPayment(res.data);
                }
            } catch (err) {
                console.error("Failed to fetch payment details:", err);
            } finally {
                setIsDetailLoading(false);
            }
        }
    };

    const toggleExpand = (paymentId: string) => {
        setExpandedPaymentId(prev => prev === paymentId ? null : paymentId);
    };

    const renderStatusBadge = (status: string, failureReason?: string) => {
        const s = (status || '').toLowerCase();
        if (s === 'paid' || s === 'success' || s === 'successful') {
            return (
                <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 gap-1 font-semibold border-emerald-200">
                    <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                    Paid
                </Badge>
            );
        }
        if (s === 'failed') {
            return (
                <div className="flex flex-col items-start gap-0.5">
                    <Badge className="bg-rose-100 text-rose-800 hover:bg-rose-100 gap-1 font-semibold border-rose-200">
                        <XCircle className="h-3 w-3 text-rose-600" />
                        Failed
                    </Badge>
                    {failureReason && (
                        <span className="text-[11px] text-rose-600 font-medium max-w-[140px] truncate" title={failureReason}>
                            {failureReason}
                        </span>
                    )}
                </div>
            );
        }
        return (
            <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 gap-1 font-semibold border-amber-200">
                <AlertCircle className="h-3 w-3 text-amber-600" />
                {status || 'Pending'}
            </Badge>
        );
    };

    return (
        <div className="space-y-8 w-full min-w-0">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Payment Management</h1>
                    <p className="text-slate-500">Track payment gateway transactions, failure reasons, and guest checkout logs.</p>
                </div>
                <Button onClick={handleRefresh} variant="outline" className="gap-2 border-slate-200 text-slate-700 hover:bg-slate-50">
                    <RefreshCw className="h-4 w-4" />
                    Refresh
                </Button>
            </div>

            {error && (
                <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2">
                    <Info className="h-4 w-4 text-rose-600 shrink-0" />
                    <span>Error: {error}</span>
                </div>
            )}

            <Card className="border-none shadow-sm w-full overflow-hidden">
                <CardHeader className="space-y-4">
                    {/* Tab Selection: Gateway vs Pending (Commented out) */}
                    {/* 
                    <div className="flex border-b border-slate-200">
                        <button
                            type="button"
                            onClick={() => setPaymentType('gateway')}
                            className={`pb-3 px-4 text-sm font-bold border-b-2 transition-all ${
                                paymentType === 'gateway'
                                    ? 'border-indigo-600 text-indigo-600'
                                    : 'border-transparent text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            💳 Gateway Payment History (ICICI / PG)
                        </button>
                        <button
                            type="button"
                            onClick={() => setPaymentType('pending')}
                            className={`pb-3 px-4 text-sm font-bold border-b-2 transition-all ${
                                paymentType === 'pending'
                                    ? 'border-indigo-600 text-indigo-600'
                                    : 'border-transparent text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            ⏳ Pending Manual Payments
                        </button>
                    </div>
                    */}

                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <CardTitle>Transactions Log</CardTitle>
                            <CardDescription>
                                A real-time list of payments and checkout attempts processed via ICICI Payment Gateway.
                            </CardDescription>
                        </div>
                    </div>

                    {/* Unified Search & Status Filter Bar (Matching Image 2) */}
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50/80 p-2.5 rounded-2xl border border-slate-200/80">
                        {/* Search Input with Search Icon Inside (Image 2 style) */}
                        <div className="relative w-full sm:w-80">
                            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type="text"
                                placeholder="Search by course title or keywords..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="h-10 pl-9 pr-3 w-full rounded-xl border border-slate-200/90 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800 placeholder:text-slate-400"
                            />
                        </div>

                        {/* Status Select Dropdown on Right */}
                        <div className="w-full sm:w-auto">
                            <Select
                                value={statusFilter}
                                onValueChange={(val) => setStatusFilter(val as any)}
                            >
                                <SelectTrigger className="h-10 w-full sm:w-48 bg-white border border-slate-200 text-slate-700 font-semibold rounded-xl text-sm shadow-xs focus:ring-2 focus:ring-indigo-500/20">
                                    <SelectValue placeholder="All Statuses" />
                                </SelectTrigger>
                                <SelectContent className="bg-white border border-slate-200 rounded-xl shadow-xl font-medium text-sm z-50">
                                    <SelectItem value="all" className="cursor-pointer hover:bg-slate-50 focus:bg-indigo-50 focus:text-indigo-600">All Statuses</SelectItem>
                                    <SelectItem value="paid" className="cursor-pointer hover:bg-slate-50 focus:bg-emerald-50 focus:text-emerald-700 font-medium">Successful / Paid</SelectItem>
                                    <SelectItem value="pending" className="cursor-pointer hover:bg-slate-50 focus:bg-amber-50 focus:text-amber-700 font-medium">Pending / Redirect</SelectItem>
                                    <SelectItem value="failed" className="cursor-pointer hover:bg-slate-50 focus:bg-rose-50 focus:text-rose-700 font-medium">Failed / Cancelled</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardHeader>

                <CardContent className="overflow-x-auto">
                    {isLoading ? (
                        <div className="flex justify-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                        </div>
                    ) : (
                        <>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>User / Customer</TableHead>
                                        <TableHead>Course</TableHead>
                                        <TableHead>Txn ID / Gateway</TableHead>
                                        <TableHead>Amount</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Date & Time</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {adminPayments && adminPayments.map((item: any) => (
                                        <Fragment key={item.id}>
                                            <TableRow className={expandedPaymentId === item.id ? "bg-slate-50/50" : ""}>
                                                <TableCell>
                                                    <div className="flex flex-col">
                                                        <span className="font-bold text-slate-900">{getPayerName(item)}</span>
                                                        <span className="text-xs text-slate-500">{item.userEmail || item.customerEmail || item.email || "-"}</span>
                                                        {(item.userPhone || item.customerPhone || item.phone) ? (
                                                            <span className="text-[11px] text-slate-400 font-medium">{item.userPhone || item.customerPhone || item.phone}</span>
                                                        ) : null}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="max-w-[200px] truncate font-medium text-slate-700" title={item.courseTitle}>
                                                        {item.courseTitle || "-"}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex flex-col text-xs">
                                                        <span className="font-mono text-slate-700 font-bold select-all" title={item.merchantTxnNo || item.transactionId || ""}>
                                                            {item.merchantTxnNo || item.transactionId || "-"}
                                                        </span>
                                                        <span className="text-[10px] text-indigo-600 font-bold uppercase tracking-wider">
                                                            {getGateway(item)}
                                                        </span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <span className="font-bold text-slate-900">
                                                        {item.formattedAmount || `₹${getAmount(item).toLocaleString("en-IN")}`}
                                                    </span>
                                                </TableCell>
                                                <TableCell>
                                                    {renderStatusBadge(item.status, item.failureReason)}
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-1.5 text-slate-500 text-xs font-medium">
                                                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                                                        {item.createdAt ? new Date(item.createdAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '-'}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <div className="flex items-center justify-end gap-1">
                                                        <Button
                                                            onClick={() => handleOpenDetail(item)}
                                                            variant="outline"
                                                            size="sm"
                                                            className="text-xs font-semibold h-8 border-slate-200 text-slate-700 hover:bg-indigo-50 hover:text-indigo-600"
                                                        >
                                                            Details
                                                        </Button>
                                                        <Button
                                                            onClick={() => toggleExpand(item.id)}
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-8 w-8 p-0 text-slate-400 hover:text-slate-700"
                                                            title={expandedPaymentId === item.id ? "Hide details" : "Expand"}
                                                        >
                                                            {expandedPaymentId === item.id ? (
                                                                <ChevronUp className="h-4 w-4" />
                                                            ) : (
                                                                <ChevronDown className="h-4 w-4" />
                                                            )}
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                            {expandedPaymentId === item.id && (
                                                <TableRow className="bg-slate-50/50 hover:bg-slate-50/50">
                                                    <TableCell colSpan={7} className="p-4 border-t border-slate-100">
                                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm text-slate-600 bg-white p-5 rounded-xl border border-slate-200/60 shadow-sm">
                                                            <div className="space-y-2 text-left">
                                                                <h4 className="font-bold text-indigo-600 uppercase text-[10px] tracking-wider font-mono">Payer Details</h4>
                                                                <div className="space-y-1">
                                                                    <div className="flex justify-between border-b border-slate-100 py-1.5">
                                                                        <span className="text-slate-400 text-xs">Name:</span>
                                                                        <span className="font-semibold text-slate-900">{getPayerName(item)}</span>
                                                                    </div>
                                                                    <div className="flex justify-between border-b border-slate-100 py-1.5">
                                                                        <span className="text-slate-400 text-xs">Email:</span>
                                                                        <span className="font-mono text-slate-900 text-xs break-all">{item.userEmail || item.customerEmail || item.email || "-"}</span>
                                                                    </div>
                                                                    <div className="flex justify-between border-b border-slate-100 py-1.5">
                                                                        <span className="text-slate-400 text-xs">Phone:</span>
                                                                        <span className="text-slate-900">{item.userPhone || item.customerPhone || item.phone || "-"}</span>
                                                                    </div>
                                                                    <div className="flex justify-between border-b border-slate-100 py-1.5">
                                                                        <span className="text-slate-400 text-xs">User ID:</span>
                                                                        <span className="text-xs font-mono text-slate-600">{item.userId || "Guest Checkout"}</span>
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            <div className="space-y-2 text-left">
                                                                <h4 className="font-bold text-indigo-600 uppercase text-[10px] tracking-wider font-mono">Transaction Metadata</h4>
                                                                <div className="space-y-1">
                                                                    <div className="flex justify-between border-b border-slate-100 py-1.5">
                                                                        <span className="text-slate-400 text-xs">Merchant Txn No:</span>
                                                                        <span className="font-mono text-xs text-slate-900 select-all font-bold">{item.merchantTxnNo || item.transactionId || "-"}</span>
                                                                    </div>
                                                                    <div className="flex justify-between border-b border-slate-100 py-1.5">
                                                                        <span className="text-slate-400 text-xs">Gateway Txn ID:</span>
                                                                        <span className="font-mono text-xs text-slate-900 select-all">{item.gatewayTxnId || "-"}</span>
                                                                    </div>
                                                                    <div className="flex justify-between border-b border-slate-100 py-1.5">
                                                                        <span className="text-slate-400 text-xs">Gateway:</span>
                                                                        <span className="font-bold text-slate-900 uppercase">{getGateway(item)}</span>
                                                                    </div>
                                                                    {item.failureReason && (
                                                                        <div className="mt-2 p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs space-y-1">
                                                                            <span className="font-bold text-rose-900 block uppercase text-[10px] tracking-wider">Failure Reason (Bank PG):</span>
                                                                            <p className="font-semibold leading-relaxed break-words">{item.failureReason}</p>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            <div className="space-y-2 text-left">
                                                                <h4 className="font-bold text-indigo-600 uppercase text-[10px] tracking-wider font-mono">Payment Overview</h4>
                                                                <div className="space-y-1">
                                                                    <div className="flex justify-between border-b border-slate-100 py-1.5">
                                                                        <span className="text-slate-400 text-xs">Course:</span>
                                                                        <span className="font-medium text-slate-900 truncate max-w-[200px]" title={item.courseTitle}>{item.courseTitle || "-"}</span>
                                                                    </div>
                                                                    <div className="flex justify-between border-b border-slate-100 py-1.5">
                                                                        <span className="text-slate-400 text-xs">Amount:</span>
                                                                        <span className="font-bold text-slate-900">{item.formattedAmount || `₹${getAmount(item).toLocaleString("en-IN")}`}</span>
                                                                    </div>
                                                                    <div className="flex justify-between border-b border-slate-100 py-1.5">
                                                                        <span className="text-slate-400 text-xs">Created At:</span>
                                                                        <span className="text-slate-900 text-xs">
                                                                            {item.createdAt ? new Date(item.createdAt).toLocaleString() : "-"}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </Fragment>
                                    ))}
                                    {(!adminPayments || adminPayments.length === 0) && (
                                        <TableRow>
                                            <TableCell colSpan={7} className="text-center py-12 text-slate-500">
                                                No transactions found matching criteria.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>

                            {paymentsPagination && paymentsPagination.totalPages > 1 && (
                                <div className="flex items-center justify-between mt-6 pt-6 border-t border-slate-100">
                                    <p className="text-sm text-slate-500">
                                        Showing page <span className="font-bold text-slate-900">{paymentsPagination.page}</span> of <span className="font-bold text-slate-900">{paymentsPagination.totalPages}</span>
                                    </p>
                                    <div className="flex gap-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handlePageChange(paymentsPagination.page - 1)}
                                            disabled={paymentsPagination.page === 1}
                                        >
                                            <ChevronLeft className="h-4 w-4 mr-1" /> Previous
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handlePageChange(paymentsPagination.page + 1)}
                                            disabled={paymentsPagination.page === paymentsPagination.totalPages}
                                        >
                                            Next <ChevronRight className="h-4 w-4 ml-1" />
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </CardContent>
            </Card>

            {/* Comprehensive Payment Details Dialog */}
            <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
                <DialogContent className="max-w-2xl rounded-2xl max-h-[85vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-xl font-bold text-slate-900">
                            <CreditCard className="h-5 w-5 text-indigo-600" />
                            Transaction Full Receipt & Gateway Log
                        </DialogTitle>
                        <DialogDescription className="text-xs text-slate-500">
                            Complete metadata, user contact details, and gateway request/response payloads.
                        </DialogDescription>
                    </DialogHeader>

                    {isDetailLoading ? (
                        <div className="flex justify-center py-8">
                            <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
                        </div>
                    ) : selectedPayment ? (
                        <div className="mt-2 space-y-4">
                            {/* Failure Alert Box if failed */}
                            {selectedPayment.status === 'failed' && (
                                <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-xl text-sm space-y-1">
                                    <div className="flex items-center gap-2 font-bold text-rose-900">
                                        <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
                                        Payment Transaction Failed
                                    </div>
                                    <p className="text-xs text-rose-700">
                                        Reason: <strong className="font-semibold">{selectedPayment.failureReason || "Transaction failed or cancelled"}</strong>
                                    </p>
                                </div>
                            )}

                            {/* Customer / User Info */}
                            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/60 space-y-2">
                                <h4 className="text-xs font-bold text-indigo-600 uppercase tracking-wider">Customer / User Info</h4>
                                <div className="grid grid-cols-2 gap-2 text-sm">
                                    <div>
                                        <span className="text-slate-500 text-xs block">Customer Name</span>
                                        <span className="font-bold text-slate-900">{getPayerName(selectedPayment)}</span>
                                    </div>
                                    <div>
                                        <span className="text-slate-500 text-xs block">Email Address</span>
                                        <span className="font-bold text-slate-900 font-mono text-xs break-all">{selectedPayment.userEmail || selectedPayment.customerEmail || selectedPayment.email || "-"}</span>
                                    </div>
                                    <div>
                                        <span className="text-slate-500 text-xs block">Phone Number</span>
                                        <span className="font-bold text-slate-900 text-xs">{selectedPayment.userPhone || selectedPayment.customerPhone || selectedPayment.phone || "-"}</span>
                                    </div>
                                    <div>
                                        <span className="text-slate-500 text-xs block">User Account</span>
                                        <span className="font-medium text-slate-700 text-xs">{selectedPayment.userId ? `Registered (${selectedPayment.userId.substring(0, 8)}...)` : "Guest Checkout"}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Course & Amount Summary */}
                            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/60 space-y-2">
                                <h4 className="text-xs font-bold text-indigo-600 uppercase tracking-wider">Purchase Summary</h4>
                                <div className="grid grid-cols-2 gap-2 text-sm">
                                    <div className="col-span-2">
                                        <span className="text-slate-500 text-xs block">Course Title</span>
                                        <span className="font-bold text-slate-900">{selectedPayment.courseTitle || "-"}</span>
                                    </div>
                                    <div>
                                        <span className="text-slate-500 text-xs block">Total Amount</span>
                                        <span className="text-base font-extrabold text-slate-950">
                                            {selectedPayment.formattedAmount || `₹${getAmount(selectedPayment).toLocaleString("en-IN")}`}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-slate-500 text-xs block">Gateway</span>
                                        <span className="font-bold text-slate-900 uppercase">{getGateway(selectedPayment)}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Gateway Payload Logs Tab */}
                            {(selectedPayment.callbackResponse || selectedPayment.initiateResponse || selectedPayment.paymentRequest) && (
                                <div className="space-y-2 border-t border-slate-100 pt-3">
                                    <div className="flex items-center justify-between">
                                        <h4 className="text-xs font-bold text-indigo-600 uppercase tracking-wider flex items-center gap-1.5">
                                            <Code className="h-3.5 w-3.5" />
                                            Gateway Technical Debug Payloads
                                        </h4>
                                    </div>
                                    
                                    {selectedPayment.callbackResponse && (
                                        <div className="space-y-1">
                                            <span className="text-[11px] font-semibold text-slate-500">Callback Response (ICICI):</span>
                                            <pre className="bg-slate-900 text-slate-100 text-[11px] p-3 rounded-xl overflow-x-auto font-mono max-h-40">
                                                {typeof selectedPayment.callbackResponse === 'string'
                                                    ? selectedPayment.callbackResponse
                                                    : JSON.stringify(selectedPayment.callbackResponse, null, 2)}
                                            </pre>
                                        </div>
                                    )}

                                    {selectedPayment.initiateResponse && (
                                        <div className="space-y-1">
                                            <span className="text-[11px] font-semibold text-slate-500">Initiate Response:</span>
                                            <pre className="bg-slate-900 text-slate-100 text-[11px] p-3 rounded-xl overflow-x-auto font-mono max-h-40">
                                                {typeof selectedPayment.initiateResponse === 'string'
                                                    ? selectedPayment.initiateResponse
                                                    : JSON.stringify(selectedPayment.initiateResponse, null, 2)}
                                            </pre>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    ) : null}
                </DialogContent>
            </Dialog>
        </div>
    );
}
