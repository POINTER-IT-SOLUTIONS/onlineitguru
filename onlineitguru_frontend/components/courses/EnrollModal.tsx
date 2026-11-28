import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle, Lock, Percent } from 'lucide-react';
import { useHomeStore } from '@/store/homeStore';
import { countryCodes } from "@/lib/country-codes";
import { useFormAntiSpam } from '@/hooks/useFormAntiSpam';

interface EnrollModalProps {
  isOpen: boolean;
  onClose: () => void;
  price: string;
  courseTitle: string;
  courseId: string;
}

const indianStates = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat",
  "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh",
  "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab",
  "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh",
  "Uttarakhand", "West Bengal", "Delhi (UT)", "Outside India"
];

export default function EnrollModal({ isOpen, onClose, price, courseTitle, courseId }: EnrollModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [state, setState] = useState('');
  const [selectedCountry, setSelectedCountry] = useState(countryCodes[0]); // Default to IN (+91)
  const [hasGst, setHasGst] = useState(false);
  const [gstNumber, setGstNumber] = useState('');

  const [promoCode, setPromoCode] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoDiscount, setPromoDiscount] = useState(0); // in Rupees

  const [isSubmitting, setIsSubmitting] = useState(false);

  const initiatePayment = useHomeStore((s) => s.initiatePayment);

  // Auto-select "Outside India" for non-IN country codes
  React.useEffect(() => {
    if (selectedCountry.code !== 'IN') {
      setState('Outside India');
    } else if (state === 'Outside India') {
      setState('');
    }
  }, [selectedCountry]);

  // Parse price
  const numericPrice = parseFloat(price.replace(/,/g, '')) || 0;

  // Calculations
  const discountedPrice = Math.max(0, numericPrice - promoDiscount);
  const gstRate = hasGst ? 0.18 : 0;
  const gstAmount = discountedPrice * gstRate;
  const grandTotal = discountedPrice + gstAmount;

  // Indian GST Intrastate check (Telangana state code is 36)
  const gstStateCode = hasGst && gstNumber.trim().length >= 2 ? gstNumber.trim().substring(0, 2) : '';
  const isIntrastate = gstStateCode === '36';

  // Validity Date (180 days from now)
  const validityDate = new Date();
  validityDate.setDate(validityDate.getDate() + 180);

  // Format to standard ordinal format, e.g., "14th Dec 2026"
  const day = validityDate.getDate();
  let ordinal = 'th';
  if (day === 1 || day === 21 || day === 31) ordinal = 'st';
  else if (day === 2 || day === 22) ordinal = 'nd';
  else if (day === 3 || day === 23) ordinal = 'rd';

  const formattedMonthYear = validityDate.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
  const formattedValidityDate = `${day}${ordinal} ${formattedMonthYear}`;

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

  const { validateSubmission, HoneypotInput } = useFormAntiSpam({ formId: "enroll_modal" });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!state) {
      alert("Please select your state.");
      return;
    }

    const spamCheck = validateSubmission({ name, phone, email });
    if (spamCheck.isSpam) {
      onClose();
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
        priceType: 'self_paced',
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
        selectedMode: 'Self Paced',
        selfPacedPrice: `₹${grandTotal}`,
        liveOnlinePrice: 'NO',
      });

      if (res.success && res.data?.paymentUrl) {
        try {
          const { trackEvent } = await import('@/lib/tracking');
          trackEvent('payment_initiated', grandTotal, { courseTitle, courseId, email });
        } catch { }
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

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 overflow-y-auto">
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ type: "spring", duration: 0.4 }}
            className="relative w-full max-w-4xl bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xl flex flex-col z-10 p-0"
          >
            {/* Close Button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 w-8 h-8 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full flex items-center justify-center z-20 hover:scale-105 transition-all shadow-sm cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Modal Body */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-0">
              {/* Left Column: Basic Details */}
              <div className="md:col-span-3 p-6 md:p-8 space-y-6">
                {/* Header Bar */}
                <div className="bg-[#1f4a9b] text-white -mx-6 md:-mx-8 -mt-6 md:-mt-8 px-6 md:px-8 py-4 mb-4">
                  <h3 className="text-base font-bold tracking-wide font-inter">1. Basic Details</h3>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <HoneypotInput />
                  {/* Row 1: Name and Phone */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label htmlFor="checkoutName" className="text-xs font-semibold text-slate-700">Name*</label>
                      <input
                        id="checkoutName"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Name*"
                        required
                        className="w-full h-11 px-3 bg-white border border-slate-300 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 transition-all text-xs shadow-sm"
                      />
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="checkoutPhone" className="text-xs font-semibold text-slate-700">Phone number*</label>
                      <div className="flex gap-1.5 sm:gap-2">
                        <div className="relative w-[110px] sm:w-[120px] shrink-0">
                          <select
                            value={selectedCountry.code}
                            onChange={(e) => {
                              const found = countryCodes.find(c => c.code === e.target.value);
                              if (found) setSelectedCountry(found);
                            }}
                            className="w-full h-11 px-2 pr-6 bg-white border border-slate-300 rounded-lg text-slate-800 appearance-none focus:outline-none focus:border-indigo-500 transition-all cursor-pointer text-xs shadow-sm truncate"
                          >
                            {countryCodes.map((c) => (
                              <option key={c.code} value={c.code}>
                                {c.name} ({c.prefix})
                              </option>
                            ))}
                          </select>
                          <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
                            <svg className="w-3 h-3 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                          </div>
                        </div>

                        <input
                          id="checkoutPhone"
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder={`${selectedCountry.prefix}-Phone Number*`}
                          required
                          className="flex-1 min-w-0 h-11 pl-2.5 pr-1.5 bg-white border border-slate-300 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 transition-all text-xs font-medium tracking-tight shadow-sm"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Row 2: Email ID */}
                  <div className="space-y-1">
                    <label htmlFor="checkoutEmail" className="text-xs font-semibold text-slate-700">Email ID*</label>
                    <input
                      id="checkoutEmail"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email*"
                      required
                      className="w-full h-11 px-3 bg-white border border-slate-300 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 transition-all text-xs shadow-sm"
                    />
                  </div>

                  {/* Row 3: State */}
                  <div className="space-y-1">
                    <label htmlFor="checkoutState" className="text-xs font-semibold text-slate-700">State*</label>
                    <div className="relative">
                      <select
                        id="checkoutState"
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        required
                        className="w-full h-11 px-3 pr-8 bg-white border border-slate-300 rounded-lg text-slate-800 appearance-none focus:outline-none focus:border-indigo-500 transition-all cursor-pointer text-xs shadow-sm"
                      >
                        <option value="" disabled>Select State</option>
                        {indianStates.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                        <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                      </div>
                    </div>
                  </div>

                  {/* Row 4: GST option */}
                  <div className="space-y-3 pt-1">
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={hasGst}
                        onChange={(e) => setHasGst(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span>I have a GST Number (Optional)</span>
                    </label>

                    {hasGst && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        className="space-y-1"
                      >
                        <input
                          type="text"
                          value={gstNumber}
                          onChange={(e) => setGstNumber(e.target.value)}
                          placeholder="Enter GSTIN Number (e.g. 07AAAAA1111A1Z1)"
                          required={hasGst}
                          className="w-full h-11 px-3 bg-white border border-slate-300 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 transition-all text-xs shadow-sm"
                        />
                      </motion.div>
                    )}
                  </div>

                  {/* Proceed Button */}
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full sm:w-48 h-12 rounded-lg bg-[#1f4a9b] hover:bg-[#153470] disabled:opacity-50 text-white font-bold text-sm transition-all shadow-md cursor-pointer flex items-center justify-center gap-2 mt-4"
                  >
                    {isSubmitting ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      "Proceed"
                    )}
                  </button>
                </form>

                {/* Secure Badge */}
                <div className="flex items-center gap-1.5 text-slate-400 text-[10px] pt-2">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Secure 256-bit SSL encrypted checkout</span>
                </div>
              </div>

              {/* Right Column: Order Summary */}
              <div className="md:col-span-2 bg-slate-50 border-l border-slate-200 p-6 md:p-8 flex flex-col justify-between space-y-6">
                <div>
                  {/* Order Summary Title block */}
                  <div className="bg-[#f3ead7] -mx-6 md:-mx-8 -mt-6 md:-mt-8 px-6 md:px-8 py-4 mb-4 flex items-center gap-2 text-slate-800 border-b border-slate-200">
                    <svg className="w-4 h-4 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                    <h3 className="text-sm font-bold tracking-wide font-inter uppercase">Order Summary</h3>
                  </div>

                  <div className="space-y-4">
                    {/* Course Title and learning type */}
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm leading-tight">{courseTitle}</h4>
                      <p className="text-xs text-slate-500 mt-0.5">Self Paced Learning</p>

                      {/* Validity */}
                      <div className="flex items-center gap-1.5 mt-2 text-slate-600 text-[10px] bg-slate-200/50 w-fit px-2 py-0.5 rounded-full border border-slate-200">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Valid till {formattedValidityDate}</span>
                        <span className="bg-[#b3d7f4] text-[#1c4d7c] font-bold px-1.5 py-0.2 rounded text-[9px]">180 days</span>
                      </div>
                    </div>

                    {/* Promo code input */}
                    <div className="pt-4 border-t border-slate-200 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs text-slate-600 font-semibold">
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
                          className="flex-1 h-10 px-3 bg-white border border-slate-300 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 disabled:opacity-60 transition-all text-xs"
                        />
                        <button
                          type="button"
                          onClick={handleApplyPromo}
                          disabled={promoApplied}
                          className="px-4 h-10 bg-[#b3c7e0] text-slate-800 hover:bg-[#9cb6d5] disabled:opacity-60 text-xs font-bold rounded-lg transition-all cursor-pointer"
                        >
                          APPLY
                        </button>
                      </div>
                    </div>

                    {/* Program Fees line */}
                    <div className="flex justify-between items-center text-xs text-slate-600 pt-2 font-medium">
                      <span>Program Fees</span>
                      <span>₹ {numericPrice.toFixed(2)}</span>
                    </div>

                    {/* Billing Details Block */}
                    <div className="pt-4 border-t border-slate-200 space-y-2">
                      <h5 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Billing Details</h5>

                      {promoApplied && (
                        <div className="flex justify-between items-center text-xs text-emerald-600 font-medium">
                          <span>Promo Discount</span>
                          <span>- ₹ {promoDiscount.toFixed(2)}</span>
                        </div>
                      )}

                      <div className="flex justify-between items-center text-xs text-slate-700 font-medium">
                        <span>Total Price</span>
                        <span>₹ {discountedPrice.toFixed(2)}</span>
                      </div>

                      {hasGst ? (
                        isIntrastate ? (
                          <>
                            <div className="flex justify-between items-center text-[11px] text-slate-500 font-medium">
                              <span>CGST (9.00%)</span>
                              <span>₹ {(gstAmount / 2).toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between items-center text-[11px] text-slate-500 font-medium">
                              <span>SGST (9.00%)</span>
                              <span>₹ {(gstAmount / 2).toFixed(2)}</span>
                            </div>
                          </>
                        ) : (
                          <div className="flex justify-between items-center text-[11px] text-slate-500 font-medium">
                            <span>IGST (18.00%)</span>
                            <span>₹ {gstAmount.toFixed(2)}</span>
                          </div>
                        )
                      ) : (
                        <div className="flex justify-between items-center text-[11px] text-slate-500 font-medium">
                          <span>GST (0.00%)</span>
                          <span>₹ 0.00</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Grand Total Footer */}
                <div className="pt-4 border-t border-slate-300 flex justify-between items-baseline">
                  <span className="text-xs font-bold text-slate-800 uppercase">Grand Total</span>
                  <span className="text-lg font-black text-slate-800 font-inter">₹ {grandTotal.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
