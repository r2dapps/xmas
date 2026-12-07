import React from 'react';

interface LoadingExperienceProps {
  message?: string;
}

export const LoadingExperience: React.FC<LoadingExperienceProps> = ({
  message = 'Preparing your evergreen sanctuary…',
}) => {
  return (
    <main
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B1F15] text-[#F7F1E5] px-6"
      aria-busy="true"
    >
      <div className="flex flex-col items-center max-w-sm text-center gap-6">
        <svg
          className="w-16 h-16 text-[#D4B475]"
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M32 6L35 16L45 17L37 23L40 33L32 27L24 33L27 23L19 17L29 16L32 6Z"
            fill="currentColor"
          />
          <path
            d="M32 22L44 37H37L47 50H17L27 37H20L32 22Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <rect x="29" y="50" width="6" height="7" fill="currentColor" />
        </svg>
        <div className="space-y-2">
          <h1 className="font-display text-3xl font-semibold tracking-wide text-[#F7F1E5]">
            Noel Together
          </h1>
          <p className="text-sm text-[#CFC4B0]">{message}</p>
        </div>
      </div>
    </main>
  );
};
