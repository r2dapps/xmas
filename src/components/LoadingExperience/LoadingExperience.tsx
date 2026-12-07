import React from 'react';

interface LoadingExperienceProps {
  message?: string;
}

export const LoadingExperience: React.FC<LoadingExperienceProps> = ({
  message = 'Preparing Santa’s winter valley & evergreen sanctuary…',
}) => {
  return (
    <main
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_28%,#173828_0%,#0B1F15_62%,#050E09_100%)] text-[#F7F1E5] px-6 overflow-hidden"
      aria-busy="true"
    >
      <div className="flex flex-col items-center max-w-md w-full text-center gap-6">
        {/* Animated Santa Sleigh & Bethlehem Star SVG */}
        <div className="relative w-64 h-36 flex items-center justify-center">
          <svg
            className="w-full h-full drop-shadow-[0_0_18px_rgba(229,202,148,0.35)]"
            viewBox="0 0 260 130"
            fill="none"
            aria-hidden="true"
          >
            {/* Starry Night Sky Dots */}
            <circle cx="28" cy="26" r="1.6" fill="#F7F1E5" fillOpacity="0.7" />
            <circle cx="72" cy="18" r="1.3" fill="#E5CA94" fillOpacity="0.8" />
            <circle cx="195" cy="24" r="1.8" fill="#F7F1E5" fillOpacity="0.7" />
            <circle cx="232" cy="40" r="1.4" fill="#E5CA94" fillOpacity="0.6" />
            <circle cx="52" cy="56" r="1.2" fill="#F7F1E5" fillOpacity="0.5" />

            {/* Radiant Bethlehem Star */}
            <path
              d="M208 14L211 23L220 24L213 30L215 39L208 34L201 39L203 30L196 24L205 23L208 14Z"
              fill="#E5CA94"
            />

            {/* Golden Sleigh Flight Trail */}
            <path
              d="M18 92 Q86 80 148 64"
              stroke="#D4B475"
              strokeWidth="1.5"
              strokeDasharray="4 4"
              strokeOpacity="0.65"
            />

            {/* Animated Santa Sleigh + Reindeer Silhouette */}
            <g className="animate-[bounce_2.4s_ease-in-out_infinite]">
              {/* Sleigh Runners & Body */}
              <path
                d="M44 88 H92 C98 88 103 83 104 77"
                stroke="#D4B475"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <path
                d="M46 76 L52 84 H86 L92 73 H72 L67 66 H46 Z"
                fill="#A61C24"
                stroke="#E5CA94"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              {/* Santa Silhouette & Hat */}
              <circle cx="62" cy="61" r="6" fill="#F7F1E5" />
              <path d="M55 58 C56 49 67 48 70 56 Z" fill="#A61C24" />
              <circle cx="71" cy="56" r="2.2" fill="#F7F1E5" />
              {/* Gift Sack */}
              <circle cx="51" cy="69" r="6.5" fill="#D4B475" />

              {/* Reins */}
              <path
                d="M92 72 Q115 68 138 62"
                stroke="#E5CA94"
                strokeWidth="1.2"
                strokeOpacity="0.85"
              />

              {/* Lead Reindeer */}
              <g transform="translate(128, 48)">
                <ellipse cx="14" cy="18" rx="10" ry="5.5" fill="#C9A462" />
                <path d="M20 15 L26 6 L31 7 L25 18 Z" fill="#C9A462" />
                {/* Antlers */}
                <path
                  d="M25 6 L22 0 M25 4 L28 0 M27 6 L31 2"
                  stroke="#E5CA94"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                />
                {/* Rudolph Nose */}
                <circle cx="32" cy="7.5" r="2.1" fill="#E63946" />
                {/* Legs */}
                <path
                  d="M8 22 L4 30 M12 22 L10 30 M18 22 L22 29 M21 21 L27 28"
                  stroke="#C9A462"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </g>
            </g>

            {/* Rolling Snow Horizon */}
            <path
              d="M0 112 Q65 98 130 110 T260 106 V130 H0 Z"
              fill="#173828"
              fillOpacity="0.7"
            />
          </svg>
        </div>

        <div className="space-y-2">
          <h1 className="font-display text-3xl font-semibold tracking-wide text-[#F7F1E5]">
            Noel Together
          </h1>
          <p className="text-sm text-[#CFC4B0]">{message}</p>
        </div>

        {/* Smooth Holiday Progress Bar */}
        <div className="w-56 h-1.5 rounded-full bg-[#173828] overflow-hidden border border-[#D4B475]/25">
          <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#A61C24] via-[#D4B475] to-[#E5CA94] animate-[pulse_1.4s_ease-in-out_infinite]" />
        </div>
      </div>
    </main>
  );
};
