"use client";

import React from "react";

const brands = [
  { name: "Accenture", slug: "accenture" },
  { name: "Cisco", slug: "cisco" },
  { name: "Google", slug: "google" },
  { name: "Microsoft", slug: "microsoft" },
  { name: "Amazon", slug: "amazon" },
  { name: "Dell", slug: "dell" },
  { name: "Bosch", slug: "bosch" },
  { name: "Vodafone", slug: "vodafone" },
  { name: "Airbus", slug: "airbus" },
  { name: "Cognizant", slug: "cognizant" },
  // { name: "Capgemini", slug: "capgemini" },
  { name: "Infosys", slug: "infosys" },
  { name: "IBM", slug: "ibm" },
  { name: "Salesforce", slug: "salesforce" },
  { name: "Oracle", slug: "oracle" },
  { name: "Intel", slug: "intel" },
];

function BrandLogo({ brand }: { brand: { name: string; slug: string } }) {
  const [imgError, setImgError] = React.useState(false);

  if (brand.slug === "capgemini") {
    return (
      <div
        className="group flex items-center justify-center px-6 py-4 bg-white border border-slate-200/60 rounded-2xl shadow-sm hover:shadow-md hover:border-purple-300 transition-all duration-300 transform hover:-translate-y-0.5 w-[160px] h-[72px] shrink-0 cursor-pointer"
        title="Capgemini"
      >
        <div className="flex items-center gap-1.5 opacity-50 group-hover:opacity-100 transition-all">
          <svg className="w-5 h-5 text-[#0070AD] fill-current" viewBox="0 0 24 24">
            <path d="M12 2L2 19h20L12 2zm0 4.2L18.6 17H5.4L12 6.2z"/>
          </svg>
          <span className="font-extrabold text-slate-800 group-hover:text-purple-600 text-sm tracking-tight transition-colors">
            Capgemini
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className="group flex items-center justify-center px-6 py-4 bg-white border border-slate-200/60 rounded-2xl shadow-sm hover:shadow-md hover:border-purple-300 transition-all duration-300 transform hover:-translate-y-0.5 w-[160px] h-[72px] shrink-0 cursor-pointer"
      title={brand.name}
    >
      {!imgError ? (
        <img
          src={`https://cdn.jsdelivr.net/npm/simple-icons@v11/icons/${brand.slug}.svg`}
          alt={brand.name}
          className="h-7 w-[100px] object-contain filter grayscale opacity-50 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-300"
          loading="lazy"
          onError={() => setImgError(true)}
        />
      ) : (
        <span className="font-extrabold text-slate-700 group-hover:text-purple-600 text-sm tracking-tight transition-colors truncate">
          {brand.name}
        </span>
      )}
    </div>
  );
}

export default function LogoTicker() {
  // Split brands into two sets for the dual row marquee
  const firstRow = brands.slice(0, 8);
  const secondRow = brands.slice(8);

  // Repeat the arrays to ensure infinite smooth scrolling
  const scrollingFirstRow = [...firstRow, ...firstRow, ...firstRow];
  const scrollingSecondRow = [...secondRow, ...secondRow, ...secondRow];

  return (
    <section className="py-20 bg-slate-50 border-y border-slate-100 overflow-hidden relative z-10">
      <style
        dangerouslySetInnerHTML={{
          __html: `
          @keyframes marqueeLeft {
            0% { transform: translateX(0%); }
            100% { transform: translateX(-33.333%); }
          }
          @keyframes marqueeRight {
            0% { transform: translateX(-33.333%); }
            100% { transform: translateX(0%); }
          }
          .marquee-track-left {
            display: flex;
            width: max-content;
            animation: marqueeLeft 35s linear infinite;
          }
          .marquee-track-right {
            display: flex;
            width: max-content;
            animation: marqueeRight 35s linear infinite;
          }
          .marquee-track-left:hover, .marquee-track-right:hover {
            animation-play-state: paused;
          }
        `,
        }}
      />

      <div className="max-w-7xl mx-auto px-6 lg:px-8 text-center mb-12">
        <span className="inline-block px-4 py-1.5 mb-3 text-xs font-bold text-purple-600 bg-purple-100/80 border border-purple-200/60 rounded-full uppercase tracking-widest font-mono">
          Industry Trust
        </span>
        <h3 className="text-2xl sm:text-3xl font-extrabold font-inter text-slate-800 tracking-tight">
          Empowering <span className="bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent font-bold"> Professionals Across</span> the Globe
        </h3>
        <p className="text-slate-500 text-sm max-w-md mx-auto mt-2">
          We equip teams with the skills to succeed in a rapidly evolving tech landscape.
        </p>
      </div>

      <div className="relative flex flex-col gap-6 w-full">
        {/* Gradient edge masks */}
        <div className="absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-slate-50 to-transparent z-20 pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-slate-50 to-transparent z-20 pointer-events-none" />

        {/* Row 1: Left scrolling */}
        <div className="marquee-track-left gap-6 px-3">
          {scrollingFirstRow.map((brand, idx) => (
            <BrandLogo key={`row1-${brand.slug}-${idx}`} brand={brand} />
          ))}
        </div>

        {/* Row 2: Right scrolling */}
        <div className="marquee-track-right gap-6 px-3">
          {scrollingSecondRow.map((brand, idx) => (
            <BrandLogo key={`row2-${brand.slug}-${idx}`} brand={brand} />
          ))}
        </div>
      </div>
    </section>
  );
}