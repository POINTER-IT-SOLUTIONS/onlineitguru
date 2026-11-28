import React from 'react';

export default function InfinityConnector() {
  return (
    <svg
      width="60"
      height="90"
      viewBox="0 0 100 200"
      style={{ overflow: 'visible' }}
    >
      <defs>
        <linearGradient id="trailGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#0f1f45" stopOpacity="0" />
          <stop offset="35%" stopColor="#3a5ab0" />
          <stop offset="65%" stopColor="#5b8fe0" />
          <stop offset="100%" stopColor="#1a3270" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* faint static track, rotated 90deg so the loop reads vertically */}
      <path
        transform="rotate(90 50 100)"
        d="M100,50 C100,22.4 77.6,0 50,0 C22.4,0 0,22.4 0,50 C0,77.6 22.4,100 50,100 C77.6,100 100,77.6 100,50 C100,22.4 122.4,0 150,0 C177.6,0 200,22.4 200,50 C200,77.6 177.6,100 150,100 C122.4,100 100,77.6 100,50 Z"
        fill="none"
        stroke="#1a3270"
        strokeOpacity="0.25"
        strokeWidth="5"
      />

      {/* animated flowing trail */}
      <path
        transform="rotate(90 50 100)"
        d="M100,50 C100,22.4 77.6,0 50,0 C22.4,0 0,22.4 0,50 C0,77.6 22.4,100 50,100 C77.6,100 100,77.6 100,50 C100,22.4 122.4,0 150,0 C177.6,0 200,22.4 200,50 C200,77.6 177.6,100 150,100 C122.4,100 100,77.6 100,50 Z"
        fill="none"
        stroke="url(#trailGrad)"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray="160 470"
      >
        <animate
          attributeName="stroke-dashoffset"
          from="0"
          to="-630"
          dur="2.2s"
          repeatCount="indefinite"
        />
      </path>
    </svg>
  );
}