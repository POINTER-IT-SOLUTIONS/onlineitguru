"use client";

import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import LeadCaptureModal from "@/components/modals/LeadCaptureModal";

const MicrosoftLogo = () => (
  <svg className="h-6 w-auto" viewBox="0 0 120 30" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="4" width="9" height="9" fill="#F25022" />
    <rect x="10" y="4" width="9" height="9" fill="#7FBA00" />
    <rect x="0" y="14" width="9" height="9" fill="#00A4EF" />
    <rect x="10" y="14" width="9" height="9" fill="#FFB900" />
    <text x="25" y="16" fill="#1A202C" fontSize="14" fontWeight="bold" fontFamily="sans-serif">Microsoft</text>
  </svg>
);

const GoogleLogo = () => (
  <svg className="h-6 w-auto" viewBox="0 0 100 30" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 21C16.9706 21 21 16.9706 21 12C21 7.02944 16.9706 3 12 3C7.02944 3 3 7.02944 3 12C3 16.9706 7.02944 21 12 21Z" fill="white" />
    <path d="M19.875 12.225C19.875 11.625 19.8 11.1 19.725 10.575H12V13.725H16.425C16.2 14.775 15.6 15.675 14.7 16.275V18.375H17.475C19.125 16.875 19.875 14.7 19.875 12.225Z" fill="#4285F4" />
    <path d="M12 20.025C14.175 20.025 15.975 19.275 17.325 18.075L14.55 15.975C13.8 16.5 12.975 16.8 12 16.8C9.9 16.8 8.1 15.375 7.5 13.425H4.65V15.6C6 18.225 8.775 20.025 12 20.025Z" fill="#34A853" />
    <path d="M7.5 13.425C7.35 12.975 7.275 12.525 7.275 12C7.275 11.475 7.35 11.025 7.5 10.575V8.4H4.65C4.05 9.45 3.75 10.65 3.75 12C3.75 13.35 4.05 14.55 4.65 15.6L7.5 13.425Z" fill="#FBBC05" />
    <path d="M12 7.2C13.2 7.2 14.25 7.575 15.075 8.325L17.4 6C15.975 4.65 14.175 3.975 12 3.975C8.775 3.975 6 5.775 4.65 8.4L7.5 10.575C8.1 8.625 9.9 7.2 12 7.2Z" fill="#EA4335" />
    <text x="26" y="18" fill="#1A202C" fontSize="14" fontWeight="bold" fontFamily="sans-serif">Google</text>
  </svg>
);

const AwsLogo = () => (
  <svg className="h-6 w-auto" viewBox="0 0 80 30" fill="none" xmlns="http://www.w3.org/2000/svg">
    <text x="5" y="16" fill="#1A202C" fontSize="16" fontWeight="bold" fontFamily="sans-serif">aws</text>
    <path d="M10 18C15 20.5 23 20.5 27 18" stroke="#FF9900" strokeWidth="2" strokeLinecap="round" />
    <path d="M27 18L25 15.5M27 18L24 20" stroke="#FF9900" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const PmiLogo = () => (
  <svg className="h-6 w-auto" viewBox="0 0 160 30" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="2" width="26" height="26" rx="4" fill="#0077C8" />
    <path d="M7 8H15C17.5 8 19 9.2 19 11.5C19 13.8 17.5 15 15 15H10V21H7V8ZM10 12.5H15C15.8 12.5 16 12.2 16 11.5C16 10.8 15.8 10.5 15 10.5H10V12.5Z" fill="white" />
    <rect x="18" y="16" width="8" height="8" rx="1.5" fill="#FF5F00" />
    <text x="32" y="12" fill="#1A202C" fontSize="8" fontWeight="bold" fontFamily="sans-serif">Project</text>
    <text x="32" y="20" fill="#1A202C" fontSize="8" fontWeight="bold" fontFamily="sans-serif">Management</text>
    <text x="32" y="28" fill="#0077C8" fontSize="8" fontWeight="bold" fontFamily="sans-serif">Institute</text>
  </svg>
);

const ScrumAllianceLogo = () => (
  <svg className="h-6 w-auto" viewBox="0 0 150 30" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="15" cy="15" r="9" stroke="#00A3E0" strokeWidth="2" fill="none" />
    <path d="M11 15H19M15 11V19" stroke="#FFB81C" strokeWidth="2" />
    <text x="29" y="19" fill="#1A202C" fontSize="12" fontWeight="bold" fontFamily="sans-serif">Scrum Alliance</text>
  </svg>
);

const PeopleCertLogo = () => (
  <svg className="h-6 w-auto" viewBox="0 0 150 30" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="15" cy="15" r="11" fill="#E30613" />
    <path d="M11 14.5L14 17.5L19 11.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <text x="32" y="19" fill="#1A202C" fontSize="14" fontWeight="900" fontFamily="sans-serif" letterSpacing="-0.5">PeopleCert</text>
    <text x="32" y="26" fill="#E30613" fontSize="5.5" fontWeight="bold" fontFamily="sans-serif" letterSpacing="0.3">All talents. Certified.</text>
  </svg>
);

const IitDelhiLogo = () => (
  <svg className="h-6 w-auto" viewBox="0 0 150 30" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="15" cy="15" r="11" stroke="#E65100" strokeWidth="1.8" fill="none" />
    <circle cx="15" cy="15" r="5" fill="#E65100" />
    <path d="M15 4V8M15 22V26M4 15H8M22 15H26" stroke="#E65100" strokeWidth="1.2" />
    <text x="32" y="12" fill="#1A202C" fontSize="8" fontWeight="bold" fontFamily="sans-serif">Technology</text>
    <text x="32" y="20" fill="#1A202C" fontSize="8" fontWeight="bold" fontFamily="sans-serif">Innovation Hub</text>
    <text x="32" y="28" fill="#E65100" fontSize="8" fontWeight="black" fontFamily="sans-serif">of IIT Delhi (IHFC)</text>
  </svg>
);

const MichiganLogo = () => (
  <svg className="h-6 w-auto" viewBox="0 0 160 30" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M4 4H10V8.5L14 4H19.5V26H15.5V11.5L11.5 16H8.5L4.5 11.5V26H0.5V4H4Z" fill="#00274C" />
    <path d="M3 3H9V7.5L13 3H18.5V25H14.5V10.5L10.5 15H7.5L3.5 10.5V25H0V3H3Z" fill="#FFCB05" />
    <text x="24" y="14" fill="#00274C" fontSize="8" fontWeight="bold" fontFamily="sans-serif">UNIVERSITY OF</text>
    <text x="24" y="24" fill="#00274C" fontSize="9" fontWeight="black" fontFamily="sans-serif" letterSpacing="0.5">MICHIGAN</text>
  </svg>
);

const IitKanpurLogo = () => (
  <svg className="h-6 w-auto" viewBox="0 0 150 30" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="15" cy="15" r="10" stroke="#003366" strokeWidth="1.8" fill="none" />
    <path d="M15 8C12.8 8 10.8 9.8 10.8 12C10.8 15 15 15 15 17.2C15 19.5 12.8 20 12.8 20.5" stroke="#003366" strokeWidth="1.2" strokeLinecap="round" />
    <circle cx="15" cy="22" r="0.8" fill="#003366" />
    <text x="32" y="17" fill="#003366" fontSize="11" fontWeight="black" fontFamily="sans-serif" letterSpacing="0.5">IIT KANPUR</text>
    <text x="32" y="25" fill="#666" fontSize="5.5" fontWeight="bold" fontFamily="sans-serif">INDIAN INSTITUTE OF TECHNOLOGY</text>
  </svg>
);

const VirginiaTechLogo = () => (
  <svg className="h-6 w-auto" viewBox="0 0 150 30" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M2.5 4H12L19.5 26H15L13 20H6L4 26H0L2.5 4ZM11.5 15.5L9.5 9.5L7.5 15.5H11.5Z" fill="#861F41" />
    <path d="M8.5 4H19.5V8.5H14V26H9.5V4H8.5Z" fill="#E87722" />
    <text x="24" y="13" fill="#861F41" fontSize="9" fontWeight="extrabold" fontFamily="sans-serif">VIRGINIA TECH</text>
    <text x="24" y="22" fill="#E87722" fontSize="6" fontWeight="bold" fontFamily="sans-serif" letterSpacing="0.1">PROFESSIONAL EDUCATION</text>
  </svg>
);

export default function CertificationsGrid() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <section className="py-24 bg-white text-slate-800 relative overflow-hidden z-10 font-inter border-t border-slate-100">
      <style
        dangerouslySetInnerHTML={{
          __html: `
            .bg-grid-pattern {
              background-image: linear-gradient(to right, rgba(0, 0, 0, 0.02) 1px, transparent 1px),
                                linear-gradient(to bottom, rgba(0, 0, 0, 0.02) 1px, transparent 1px);
              background-size: 60px 60px;
            }
          `,
        }}
      />

      {/* Grid background & gradient overlay */}
      <div className="absolute inset-0 bg-grid-pattern opacity-100 pointer-events-none" />
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-500/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 left-[-10%] w-[500px] h-[500px] bg-purple-500/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 lg:px-8 relative z-10">
        <div className="grid lg:grid-cols-12 gap-16 items-center">

          {/* Left Column Description */}
          <div className="lg:col-span-5 space-y-8">
            {/* <h3 className="text-2xl sm:text-3xl font-normal leading-relaxed text-slate-550 font-inter max-w-lg">
              State-of-the-art curriculum{" "}
              <span className="font-bold text-slate-900">
                co-created and certified by world-class
              </span>{" "}
              certification bodies, universities and organizations
            </h3> */}
            <h3 className="text-2xl sm:text-3xl font-bold leading-relaxed text-slate-550 font-inter max-w-lg">
              Industry-Aligned Curriculum Designed with Real-World Skills in Mind
            </h3>
            <div>
              <Button
                type="button"
                onClick={() => setIsOpen(true)}
                className="w-full sm:w-72 h-14 rounded-full bg-slate-900 hover:bg-slate-800 text-white font-bold transition-all border-0 shadow-lg cursor-pointer flex items-center justify-center gap-2 group active:scale-95"
              >
                <span>Contact Us</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </div>
          </div>

          {/* Right Column Logo Cards Grid */}
          <div className="lg:col-span-7">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 items-center">
              {/* Microsoft */}
              <div className="flex items-center justify-center p-3 bg-white border border-slate-100 rounded-xl shadow-sm h-16 w-full transform hover:scale-[1.02] hover:bg-white hover:border-indigo-200 hover:shadow-md transition-all duration-300 overflow-hidden">
                <img src="/microsoft.jpeg" alt="Microsoft" className="h-6 sm:h-7 w-auto max-w-[100px] object-contain" />
              </div>

              {/* Google */}
              <div className="flex items-center justify-center p-3 bg-white border border-slate-100 rounded-xl shadow-sm h-16 w-full transform hover:scale-[1.02] hover:bg-white hover:border-indigo-200 hover:shadow-md transition-all duration-300 overflow-hidden">
                <img src="/google.jpeg" alt="Google" className="h-6 sm:h-7 w-auto max-w-[100px] object-contain" />
              </div>

              {/* AWS */}
              <div className="flex items-center justify-center p-3 bg-white border border-slate-100 rounded-xl shadow-sm h-16 w-full transform hover:scale-[1.02] hover:bg-white hover:border-indigo-200 hover:shadow-md transition-all duration-300 overflow-hidden">
                <img src="/AWS.jpeg" alt="AWS" className="h-6 sm:h-7 w-auto max-w-[100px] object-contain" />
              </div>

              {/* Apple */}
              <div className="flex items-center justify-center p-3 bg-white border border-slate-100 rounded-xl shadow-sm h-16 w-full transform hover:scale-[1.02] hover:bg-white hover:border-indigo-200 hover:shadow-md transition-all duration-300 overflow-hidden">
                <img src="/Apple.jpeg" alt="Apple" className="h-6 sm:h-7 w-auto max-w-[100px] object-contain" />
              </div>

              {/* Meta */}
              <div className="flex items-center justify-center p-3 bg-white border border-slate-100 rounded-xl shadow-sm h-16 w-full transform hover:scale-[1.02] hover:bg-white hover:border-indigo-200 hover:shadow-md transition-all duration-300 overflow-hidden">
                <img src="/insta.jpeg" alt="Insta" className="h-6 sm:h-7 w-auto max-w-[100px] object-contain" />
              </div>

              {/* Netflix */}
              <div className="flex items-center justify-center p-3 bg-white border border-slate-100 rounded-xl shadow-sm h-16 w-full transform hover:scale-[1.02] hover:bg-white hover:border-indigo-200 hover:shadow-md transition-all duration-300 overflow-hidden">
                <img src="/netflix3.jpeg" alt="Netflix" className="h-6 sm:h-7 w-auto max-w-[100px] object-contain" />
              </div>

              {/* Flipkart */}
              <div className="flex items-center justify-center p-3 bg-white border border-slate-100 rounded-xl shadow-sm h-16 w-full transform hover:scale-[1.02] hover:bg-white hover:border-indigo-200 hover:shadow-md transition-all duration-300 overflow-hidden">
                <img src="/filpkart.jpeg" alt="Flipkart" className="h-6 sm:h-7 w-auto max-w-[100px] object-contain" />
              </div>

              {/* Adobe */}
              <div className="flex items-center justify-center p-3 bg-white border border-slate-100 rounded-xl shadow-sm h-16 w-full transform hover:scale-[1.02] hover:bg-white hover:border-indigo-200 hover:shadow-md transition-all duration-300 overflow-hidden">
                <img src="/Adobe.jpeg" alt="Adobe" className="h-6 sm:h-7 w-auto max-w-[100px] object-contain" />
              </div>

              {/* Spotify */}
              <div className="flex items-center justify-center p-3 bg-white border border-slate-100 rounded-xl shadow-sm h-16 w-full transform hover:scale-[1.02] hover:bg-white hover:border-indigo-200 hover:shadow-md transition-all duration-300 overflow-hidden">
                <img src="/spotify.jpeg" alt="Spotify" className="h-6 sm:h-7 w-auto max-w-[100px] object-contain" />
              </div>

              {/* Appen */}
              <div className="flex items-center justify-center p-3 bg-white border border-slate-100 rounded-xl shadow-sm h-16 w-full transform hover:scale-[1.02] hover:bg-white hover:border-indigo-200 hover:shadow-md transition-all duration-300 overflow-hidden">
                <img src="/appen3.jpeg" alt="Appen" className="h-6 sm:h-7 w-auto max-w-[100px] object-contain" />
              </div>

              {/* And many more */}
              <div className="col-span-2 sm:col-span-2 flex items-center justify-center h-16 w-full">
                <span className="text-slate-400 font-bold text-base hover:text-slate-600 transition-colors">
                  and many more
                </span>
              </div>
            </div>
          </div>

        </div>
      </div>

      <LeadCaptureModal
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        title="Corporate Training Enquiry"
        subtitle="Fill the form and our corporate team will reach out to you"
        buttonText="Submit Enquiry"
        isCorporate={true}
        source="corporate"
      />
    </section>
  );
}
