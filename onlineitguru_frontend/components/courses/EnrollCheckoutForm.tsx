"use client";

import React, { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  CheckCircle,
  Lock,
  Percent,
  ShieldCheck,
  CreditCard,
  Landmark,
  Smartphone,
  Globe,
  Edit2,
  Calendar,
  Info
} from 'lucide-react';
import { useHomeStore } from '@/store/homeStore';
import { useAuthStore } from '@/store/auth-store';
import { countryCodes } from "@/lib/country-codes";
import Link from 'next/link';
import axiosClient from '@/lib/axios-client';
import { useFormAntiSpam } from '@/hooks/useFormAntiSpam';

const indianStates = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat",
  "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh",
  "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab",
  "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh",
  "Uttarakhand", "West Bengal", "Delhi (UT)", "Outside India"
];

export default function EnrollCheckoutForm() {
  const { validateSubmission, HoneypotInput } = useFormAntiSpam({ formId: "enroll_checkout" });
  const { user, logout } = useAuthStore();
  const searchParams = useSearchParams();
  const router = useRouter();

  const courseId = searchParams.get('courseId') || '';
  const price = searchParams.get('price') || '0';
  const courseTitle = searchParams.get('title') || 'Selected Program';
  const priceType = (searchParams.get('priceType') as 'self_paced' | 'live_online') || 'self_paced';

  // Checkout steps state
  const [activeStep, setActiveStep] = useState<1 | 2>(1);
  const [isCapturingLead, setIsCapturingLead] = useState(false);

  // Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [state, setState] = useState('');
  const [selectedCountry, setSelectedCountry] = useState(countryCodes[0]); // Default to IN (+91)
  const [hasGst, setHasGst] = useState(false);
  const [gstNumber, setGstNumber] = useState('');
  const [emailExists, setEmailExists] = useState<boolean | null>(null);
  const [isCheckingEmail, setIsCheckingEmail] = useState(false);

  const [promoCode, setPromoCode] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoDiscount, setPromoDiscount] = useState(0); // in Rupees
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  const initiatePayment = useHomeStore((s) => s.initiatePayment);
  const createEnquiry = useHomeStore((s) => s.createEnquiry);

  // Autofill details when user log in state changes
  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
      setPhone(user.phone || '');
      setEmailExists(false);
      // Auto-advance to Step 2 for logged-in users only if they already have both phone and state!
      if (user.phone && state) {
        setActiveStep(2);
      } else {
        setActiveStep(1);
      }
    }
    setIsCheckingAuth(false);
  }, [user]);

  const checkEmailAvailability = async (emailToVerify: string): Promise<boolean> => {
    if (!emailToVerify || !emailToVerify.includes('@')) {
      setEmailExists(null);
      return false;
    }
    if (user && user.email.toLowerCase() === emailToVerify.toLowerCase()) {
      setEmailExists(false);
      return false;
    }

    setIsCheckingEmail(true);
    try {
      const response = await axiosClient.post('/auth/check-email', { email: emailToVerify });
      if (response.data?.success) {
        const exists = response.data.data.exists;
        setEmailExists(exists);
        return exists;
      }
      return false;
    } catch (err) {
      console.error("Failed to check email existence:", err);
      return false;
    } finally {
      setIsCheckingEmail(false);
    }
  };

  // Auto-select "Outside India" for non-IN country codes
  useEffect(() => {
    if (selectedCountry.code !== 'IN') {
      setState('Outside India');
    } else if (state === 'Outside India') {
      setState('');
    }
  }, [selectedCountry]);

  // Parse price
  const numericPrice = parseFloat(price.replace(/,/g, '')) || 0;

  // Retrieve original price and discount percentage from query parameters with fallback
  const paramOriginalPrice = searchParams.get('originalPrice');
  const paramDiscount = searchParams.get('discount');

  const originalPrice = paramOriginalPrice
    ? Math.round(parseFloat(paramOriginalPrice.replace(/,/g, '')))
    : numericPrice;

  const discountPercentage = paramDiscount
    ? Math.round(parseFloat(paramDiscount))
    : (paramOriginalPrice && originalPrice > numericPrice ? Math.round((1 - numericPrice / originalPrice) * 100) : 0);

  // Calculations
  const discountedPrice = Math.max(0, numericPrice - promoDiscount);

  // GST applies if state is selected and is NOT "Outside India"
  const isIndianState = state && state !== "Outside India";
  const gstRate = isIndianState ? 0.18 : 0;
  const gstAmount = discountedPrice * gstRate;
  const grandTotal = discountedPrice + gstAmount;

  // Indian GST Intrastate check (Telangana state code is 36)
  const isIntrastate = (hasGst && gstNumber.trim().length >= 2)
    ? gstNumber.trim().substring(0, 2) === '36'
    : state === 'Telangana';

  // Validity Date (180 days from now)
  const validityDate = new Date();
  validityDate.setDate(validityDate.getDate() + 180);

  const day = validityDate.getDate();
  let ordinal = 'th';
  if (day === 1 || day === 21 || day === 31) ordinal = 'st';
  else if (day === 2 || day === 22) ordinal = 'nd';
  else if (day === 3 || day === 23) ordinal = 'rd';

  const formattedMonthYear = validityDate.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
  const formattedValidityDate = `${day}${ordinal} ${formattedMonthYear}`;

  // Realistic dynamic cohort dates
  const getCohortDates = () => {
    const today = new Date();
    const startDate = new Date();
    startDate.setDate(today.getDate() + (6 - today.getDay() + 7) % 7);
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + 35);

    const formatDay = (d: Date) => {
      const dNum = d.getDate();
      let ord = 'th';
      if (dNum === 1 || dNum === 21 || dNum === 31) ord = 'st';
      else if (dNum === 2 || dNum === 22) ord = 'nd';
      else if (dNum === 3 || dNum === 23) ord = 'rd';
      return `${dNum}${ord}`;
    };

    const startStr = `${formatDay(startDate)} ${startDate.toLocaleDateString('en-GB', { month: 'short' })}`;
    const endStr = `${formatDay(endDate)} ${endDate.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}`;
    return `${startStr} - ${endStr}`;
  };

  const handleApplyPromo = () => {
    if (!promoCode.trim()) return;
    const code = promoCode.trim().toUpperCase();
    if (code === 'WELCOME10' || code === 'ITGURU10') {
      const discount = Math.round(numericPrice * 0.1);
      setPromoDiscount(discount);
      setPromoApplied(true);
      alert(`Promo code applied successfully! 10% discount of ₹${discount} applied.`);
    } else {
      alert('Invalid promo code');
    }
  };

  // Submit Step 1: Basic Details as a Lead to Admin, then advance to Step 2
  const handleProceedToPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      alert("Please enter your name.");
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      alert("Please enter a valid email address.");
      return;
    }

    const spamCheck = validateSubmission({ name, phone, email });
    if (spamCheck.isSpam) {
      setActiveStep(2);
      return;
    }

    setIsCapturingLead(true);

    // Explicitly await the email check to prevent race condition
    const exists = await checkEmailAvailability(email);
    if (exists) {
      alert("This email is already registered. Please log in to complete checkout, or use a different email address.");
      setIsCapturingLead(false);
      return;
    }

    if (!phone.trim()) {
      alert("Please enter your phone number.");
      setIsCapturingLead(false);
      return;
    }
    if (!state) {
      alert("Please select your state.");
      setIsCapturingLead(false);
      return;
    }
    let rawSubscriber = phone.replace(/[^0-9]/g, '');
    const countryPrefixDigits = selectedCountry.prefix.replace(/[^0-9]/g, '');

    if (selectedCountry.code !== 'IN') {
      if (countryPrefixDigits && rawSubscriber.startsWith(countryPrefixDigits) && rawSubscriber.length > countryPrefixDigits.length + 4) {
        rawSubscriber = rawSubscriber.slice(countryPrefixDigits.length);
      }
      if (rawSubscriber.startsWith('0') && rawSubscriber.length > 7) {
        rawSubscriber = rawSubscriber.slice(1);
      }
    }

    const cleanPhone = `${selectedCountry.prefix} ${rawSubscriber}`.trim();

    try {
      const codeToCountryMap: Record<string, string> = {
        "IN": "IN", "US": "US", "CA": "CA", "GB": "GB", "AU": "AU",
        "SG": "SG", "AE": "AE", "SA": "SA", "QA": "QA", "OM": "OM",
        "KW": "KW", "BH": "BH", "NZ": "NZ", "MY": "MY", "ZA": "ZA", "IE": "IE"
      };

      await createEnquiry({
        name,
        email,
        country: codeToCountryMap[selectedCountry.code] || "IN",
        countryCode: selectedCountry.prefix,
        phone: cleanPhone,
        course: courseTitle,
        selfPaced: priceType === 'self_paced',
        livePrice: discountedPrice,
        message: `Initiated checkout for course: ${courseTitle}`,
        source: 'checkout_step_1'
      });

      setActiveStep(2);
    } catch (error) {
      console.error("Error during lead capture:", error);
      setActiveStep(2);
    } finally {
      setIsCapturingLead(false);
    }
  };

  // Submit Step 2: Redirect user to the Payment Gateway
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseId) {
      alert("Invalid course ID. Please go back and select a course.");
      return;
    }
    if (!state) {
      alert("Please select your state under Basic Details.");
      return;
    }

    setIsSubmitting(true);

    let rawSubscriber = phone.replace(/[^0-9]/g, '');
    const countryPrefixDigits = selectedCountry.prefix.replace(/[^0-9]/g, '');

    if (selectedCountry.code !== 'IN') {
      if (countryPrefixDigits && rawSubscriber.startsWith(countryPrefixDigits) && rawSubscriber.length > countryPrefixDigits.length + 4) {
        rawSubscriber = rawSubscriber.slice(countryPrefixDigits.length);
      }
      if (rawSubscriber.startsWith('0') && rawSubscriber.length > 7) {
        rawSubscriber = rawSubscriber.slice(1);
      }
    }

    const cleanPhone = selectedCountry.code === 'IN'
      ? (rawSubscriber.length > 10 ? rawSubscriber.slice(-10) : rawSubscriber)
      : `${countryPrefixDigits}${rawSubscriber}`;

    try {
      const res = await initiatePayment({
        courseId,
        priceType: priceType,
        name,
        email,
        phone: cleanPhone,
        country: selectedCountry.name,
        countryCode: selectedCountry.prefix,
        state,
        gstNumber: hasGst ? gstNumber : undefined,
        promoCode: promoApplied ? promoCode : undefined,
        amount: grandTotal,
        courseTitle,
        selectedMode: priceType === 'self_paced' ? 'Self Paced' : 'Live Online',
        selfPacedPrice: priceType === 'self_paced' ? `₹${originalPrice || price || grandTotal}` : 'NO',
        liveOnlinePrice: priceType === 'live_online' ? `₹${originalPrice || price || grandTotal}` : 'NO',
      });

      if (res.success && res.data?.paymentUrl) {
        window.location.href = res.data.paymentUrl;
      } else {
        alert(res.message || 'Payment initiation failed. Please try again.');
      }
    } catch (error: any) {
      alert(error.message || 'An error occurred during checkout.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isCheckingAuth) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-32 flex flex-col items-center justify-center space-y-4">
        <div className="w-10 h-10 border-4 border-[#1f4a9b] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-500 font-medium text-sm">Authenticating checkout session...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">

        {/* Left Column: Two-Step Accordion Flow */}
        <div className="lg:col-span-2 space-y-4">

          {/* STEP 1: BASIC DETAILS */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
            {activeStep === 1 ? (
              <>
                <div className="bg-[#1f4a9b] text-white px-5 py-4 font-bold text-base flex items-center justify-between">
                  <span>1. Basic Details</span>
                </div>

                <div className="p-6 space-y-4">
                  <HoneypotInput />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Name */}
                    <div className="space-y-1.5">
                      <label htmlFor="checkoutName" className="text-xs font-bold text-slate-650">Name*</label>
                      <input
                        id="checkoutName"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Enter full name"
                        required
                        className="w-full h-11 px-3 bg-white border border-slate-350 rounded-md text-slate-850 focus:outline-none focus:ring-1 focus:ring-[#1f4a9b] focus:border-[#1f4a9b] text-sm shadow-sm transition-all"
                      />
                    </div>

                    {/* Phone */}
                    <div className="space-y-1.5">
                      <label htmlFor="checkoutPhone" className="text-xs font-bold text-slate-655">Phone number*</label>
                      <div className="flex gap-2">
                        <div className="relative w-[110px] shrink-0 border border-slate-350 bg-[#f8fafc] rounded-md flex items-center justify-between px-2.5 h-11 text-slate-850 shadow-sm">
                          <select
                            value={selectedCountry.code}
                            onChange={(e) => {
                              const found = countryCodes.find(c => c.code === e.target.value);
                              if (found) setSelectedCountry(found);
                            }}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                          >
                            {countryCodes.map((c) => (
                              <option key={c.code} value={c.code}>
                                {c.name} ({c.prefix})
                              </option>
                            ))}
                          </select>
                          <span className="text-sm font-medium text-slate-850 truncate">{selectedCountry.code} ({selectedCountry.prefix})</span>
                          <div className="pointer-events-none text-slate-500 shrink-0 ml-1">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                          </div>
                        </div>

                        <input
                          id="checkoutPhone"
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, ''))}
                          placeholder="Phone Number"
                          required
                          className="flex-1 min-w-0 h-11 px-3 bg-white border border-slate-350 rounded-md text-slate-855 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-[#1f4a9b] focus:border-[#1f4a9b] text-sm shadow-sm transition-all"
                        />
                      </div>
                    </div>

                    {/* Email */}
                    <div className="space-y-1.5">
                      <label htmlFor="checkoutEmail" className="text-xs font-bold text-slate-650">Email ID*</label>
                      <input
                        id="checkoutEmail"
                        type="email"
                        value={email}
                        disabled={!!user}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (emailExists) setEmailExists(null);
                        }}
                        onBlur={(e) => checkEmailAvailability(e.target.value)}
                        placeholder="name@example.com"
                        required
                        className={`w-full h-11 px-3 bg-white border rounded-md text-slate-855 placeholder:text-slate-404 focus:outline-none focus:ring-1 text-sm shadow-sm transition-all disabled:bg-slate-50 disabled:text-slate-500 disabled:border-slate-200 ${emailExists ? 'border-red-500 focus:ring-red-500' : 'border-slate-350 focus:ring-[#1f4a9b]'
                          }`}
                      />
                      {emailExists && (
                        <p className="text-xs font-semibold text-red-500 mt-1">
                          This email address is already registered. Please <Link href={`/login?next=${encodeURIComponent(typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/enroll')}`} className="underline font-bold text-[#1f4a9b] hover:text-[#153470]">log in</Link> to enroll.
                        </p>
                      )}
                      {isCheckingEmail && (
                        <p className="text-[10px] text-slate-400 mt-1">Checking email availability...</p>
                      )}
                    </div>

                    {/* State */}
                    <div className="space-y-1.5">
                      <label htmlFor="checkoutState" className="text-xs font-bold text-slate-655">State*</label>
                      <div className="relative">
                        <select
                          id="checkoutState"
                          value={state}
                          onChange={(e) => setState(e.target.value)}
                          required
                          className="w-full h-11 px-3 pr-8 bg-white border border-slate-355 rounded-md text-slate-850 appearance-none focus:outline-none focus:ring-1 focus:ring-[#1f4a9b] text-sm shadow-sm cursor-pointer"
                        >
                          <option value="" disabled>Select State</option>
                          {indianStates.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500">
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* GST (Optional) */}
                  <div className="space-y-3 pt-2">
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-600 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={hasGst}
                        onChange={(e) => setHasGst(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-[#1f4a9b] focus:ring-[#1f4a9b] transition-all"
                      />
                      <span>I have a GST Number (Optional)</span>
                    </label>

                    {hasGst && (
                      <div className="space-y-1.5">
                        <input
                          type="text"
                          value={gstNumber}
                          onChange={(e) => setGstNumber(e.target.value)}
                          placeholder="Enter GSTIN Number (e.g. 07AAAAA1111A1Z1)"
                          required={hasGst}
                          className="w-full h-11 px-3 bg-white border border-slate-350 rounded-md text-slate-855 placeholder:text-slate-404 focus:outline-none focus:ring-1 focus:ring-[#1f4a9b] text-sm shadow-sm transition-all"
                        />
                      </div>
                    )}
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleProceedToPayment}
                      disabled={isCapturingLead || isCheckingEmail}
                      className="w-[180px] h-11 rounded bg-[#1f4a9b] hover:bg-[#153470] text-white font-bold text-sm transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
                    >
                      {isCapturingLead || isCheckingEmail ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        "Proceed"
                      )}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div
                onClick={() => {
                  setActiveStep(1);
                }}
                className="px-5 py-4 flex items-center justify-between transition-all hover:bg-slate-50 cursor-pointer"
              >
                <div className="space-y-1 text-left">
                  <h3 className="font-bold text-slate-800 text-sm">1. Basic Details</h3>
                  <p className="text-xs text-slate-500 font-medium">
                    {name} ({selectedCountry.prefix} {phone}) • {email} {state ? `• ${state}` : ""}
                  </p>
                </div>
                <span className="text-xs text-[#1f4a9b] flex items-center gap-1 font-semibold">
                  <Edit2 className="w-3 h-3" /> Edit
                </span>
              </div>
            )}
          </div>

          {/* STEP 2: SECURE PAYMENT */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
            {activeStep === 1 ? (
              <div className="px-5 py-4 flex items-center justify-between text-slate-450 font-bold text-base opacity-60">
                <span>2. Secure Payment</span>
                <Lock className="w-4 h-4 text-slate-400" />
              </div>
            ) : (
              <>
                <div className="bg-[#1f4a9b] text-white px-5 py-4 font-bold text-base flex items-center justify-between">
                  <span>2. Secure Payment</span>
                  <span className="text-xs bg-white/20 border border-white/20 px-2.5 py-0.5 rounded font-medium flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5" /> Secure Checkout
                  </span>
                </div>
                <div className="p-4 md:p-5 space-y-4">
                  <div className="text-center space-y-1">
                    <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wide font-inter">Secure Payment Gateway</h4>
                    <p className="text-[11px] text-slate-500 max-w-sm mx-auto leading-tight font-medium">
                      You will be securely redirected to the bank payment page to complete your course enrollment transaction.
                    </p>
                  </div>

                  <div className="bg-slate-50/60 border border-slate-150 rounded-xl p-4 space-y-3">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">We Support</div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div className="p-2.5 bg-white border border-slate-200 rounded-lg flex flex-col items-center justify-center text-center shadow-sm">
                        <CreditCard className="w-4.5 h-4.5 text-[#1f4a9b] mb-0.5" />
                        <span className="text-[11px] font-bold text-slate-700">Cards</span>
                        <span className="text-[8px] text-slate-400 mt-0.5 font-semibold">Credit / Debit</span>
                      </div>

                      <div className="p-2.5 bg-white border border-slate-200 rounded-lg flex flex-col items-center justify-center text-center shadow-sm">
                        <Landmark className="w-4.5 h-4.5 text-[#1f4a9b] mb-0.5" />
                        <span className="text-[11px] font-bold text-slate-700">Net Banking</span>
                        <span className="text-[8px] text-slate-400 mt-0.5 font-semibold">50+ Banks</span>
                      </div>

                      <div className="p-2.5 bg-white border border-slate-200 rounded-lg flex flex-col items-center justify-center text-center shadow-sm">
                        <Smartphone className="w-4.5 h-4.5 text-[#1f4a9b] mb-0.5" />
                        <span className="text-[11px] font-bold text-slate-700">UPI</span>
                        <span className="text-[8px] text-slate-400 mt-0.5 font-semibold">GPay/PhonePe</span>
                      </div>

                      <div className="p-2.5 bg-white border border-slate-200 rounded-lg flex flex-col items-center justify-center text-center shadow-sm">
                        <Globe className="w-4.5 h-4.5 text-[#1f4a9b] mb-0.5" />
                        <span className="text-[11px] font-bold text-slate-700">EMI & Wallet</span>
                        <span className="text-[8px] text-slate-400 mt-0.5 font-semibold">Easy Options</span>
                      </div>
                    </div>

                    <div className="p-3 bg-white border border-slate-200 rounded-lg space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-bold text-emerald-600">
                        <ShieldCheck className="w-4 h-4" />
                        <span>100% Secure Transaction</span>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-normal font-medium">
                        To ensure maximum protection of your payment info, all card, bank, and wallet entries are processed directly on **ICICI Bank's secure, PCI-DSS compliant hosted portal**.
                      </p>
                      <p className="text-[8px] text-slate-400 font-medium">
                        No credentials or card numbers are stored or transmitted on OnlineITGuru servers.
                      </p>
                    </div>
                  </div>

                  <div className="pt-1.5 flex flex-col items-center space-y-2">
                    <div className="text-center">
                      <span className="text-xs font-semibold text-slate-450">Total Payable: </span>
                      <span className="text-lg font-black text-slate-900 font-inter">₹ {grandTotal.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>

                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={isSubmitting}
                      className="w-full sm:w-64 h-10 rounded bg-[#1f4a9b] hover:bg-[#153470] disabled:opacity-50 text-white font-bold text-sm transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {isSubmitting ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          <span>Make Payment</span>
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-4 text-[9px] text-slate-450 pt-0.5 font-semibold">
                      <span className="flex items-center gap-1"><ShieldCheck className="w-3 h-3 text-emerald-600" /> PCI-DSS Compliant</span>
                      <span>•</span>
                      <span>Secure checkout SSL</span>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

        </div>

        {/* Right Column: Order Summary Card */}
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">

            {/* Header */}
            <div className="flex items-center gap-2 text-slate-800 pb-3 border-b border-slate-100">
              <svg className="w-4 h-4 text-[#1f4a9b]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 002-2h2a2 2 0 012 2" /></svg>
              <h3 className="font-extrabold text-sm tracking-wide uppercase">Order Summary</h3>
            </div>

            {/* Course Information */}
            <div className="space-y-3">
              <div>
                <h4 className="font-extrabold text-slate-900 text-sm leading-snug">{courseTitle}</h4>
                <div className="flex flex-col gap-1.5 mt-2.5 text-slate-550 text-xs font-semibold">
                  {/* <div className="flex items-center gap-1.5">
                    <span className="text-slate-400">📅</span>
                    <span>{getCohortDates()}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-400">⏰</span>
                    <span>Evening 19:00 PM - 23:00 PM IST</span>
                  </div> */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-400">✓</span>
                    <span>{priceType === 'self_paced' ? 'Self-Paced Learning' : 'Instructor-Led Online Training'} </span>
                  </div>
                  <div className="bg-[#e6fcf5] border border-[#c3f9e8] text-[#0ca678] rounded-lg px-2.5 py-1.5 flex items-start gap-1.5 font-semibold text-[11px] sm:text-[12px] shadow-sm mt-1">
                    <span className="text-[10px] shrink-0 mt-0.5">✅</span>
                    <span className="leading-tight">Enjoy Lifetime Access to Our Learning Platform</span>
                  </div>
                </div>
              </div>

              {/* Pricing row with crossed out original and active discount */}
              <div className="flex justify-between items-center pt-3 border-t border-slate-100 text-xs">
                <span className="text-slate-500 font-bold">Program Fees</span>
                <div className="flex items-center gap-2 font-bold">
                  {discountPercentage > 0 && (
                    <>
                      <span className="bg-blue-50 text-[#1f4a9b] px-1.5 py-0.5 rounded text-[10px]">{discountPercentage}% Off</span>
                      <span className="text-slate-400 line-through">₹{originalPrice.toLocaleString("en-IN")}</span>
                    </>
                  )}
                  <span className="text-slate-850">₹{numericPrice.toLocaleString("en-IN")}</span>
                </div>
              </div>
            </div>

            {/* Promo Code section */}
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="flex items-center gap-1 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <Percent className="w-3.5 h-3.5" />
                <span>Promo code</span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enter code here"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  disabled={promoApplied}
                  className="flex-1 h-9 px-3 bg-white border border-slate-350 rounded text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-[#1f4a9b] disabled:opacity-50 text-xs"
                />
                <button
                  type="button"
                  onClick={handleApplyPromo}
                  disabled={promoApplied}
                  className="px-4 h-9 bg-slate-100 border border-slate-300 text-slate-700 hover:bg-slate-200 disabled:opacity-60 text-xs font-bold rounded transition-all cursor-pointer shadow-sm"
                >
                  APPLY
                </button>
              </div>
            </div>

            {/* Billing breakdown details */}
            <div className="pt-4 border-t border-slate-100 space-y-2">
              <h5 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Billing Details</h5>

              <div className="flex justify-between items-center text-xs font-semibold text-slate-600">
                <span>Total Price</span>
                <span>₹ {discountedPrice.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>

              {promoApplied && (
                <div className="flex justify-between items-center text-xs font-bold text-emerald-600">
                  <span>Promo Discount</span>
                  <span>- ₹ {promoDiscount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              )}

              <div className="flex justify-between items-center text-xs font-semibold text-slate-600">
                <span>GST (18.00%)</span>
                <span>₹ {gstAmount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>

              <div className="pt-2.5 border-t border-slate-150 flex justify-between items-center">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">Grand Total</span>
                <span className="text-lg font-black text-slate-900 font-inter">
                  ₹ {grandTotal.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>

          {/* Green Alert Savings Card */}
          {activeStep === 2 && (
            <div className="bg-[#e6fcf5] border border-[#c3f9e8] text-[#0ca678] text-center rounded-xl p-3.5 flex items-center justify-center gap-2 font-bold text-xs shadow-sm">
              <span>🎁</span>
              <span>You are saving ₹ {(originalPrice - discountedPrice).toLocaleString("en-IN")} on this purchase!</span>
            </div>
          )}

          <div className="text-center pt-2">
            <Link
              href={searchParams.get('slug') ? `/${searchParams.get('slug')}` : '/courses'}
              className="text-xs font-bold text-slate-500 hover:text-[#1f4a9b] flex items-center justify-center gap-1"
            >
              &lt; Go back to program
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
