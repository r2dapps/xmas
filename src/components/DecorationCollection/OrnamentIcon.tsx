import React from 'react';
import { OrnamentType } from '../../types/christmas';

interface OrnamentIconProps {
  type: OrnamentType;
  className?: string;
}

export const OrnamentIcon: React.FC<OrnamentIconProps> = ({ type, className = 'w-7 h-7' }) => {
  switch (type) {
    case 'gold_ball':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M16 3v4" stroke="#E5CA94" strokeWidth="1.8" strokeLinecap="round" />
          <rect x="13" y="6" width="6" height="3" rx="1" fill="#D4B475" />
          <circle cx="16" cy="18" r="9.5" fill="#B41F2A" stroke="#E5CA94" strokeWidth="1.5" />
          <path d="M7.5 18h17" stroke="#E5CA94" strokeWidth="1.5" strokeDasharray="2 1.5" />
          <circle cx="13" cy="14" r="2" fill="#F7F1E5" opacity="0.45" />
        </svg>
      );

    case 'silver_ball':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M16 3v4" stroke="#D5DCE2" strokeWidth="1.8" strokeLinecap="round" />
          <rect x="13" y="6" width="6" height="3" rx="1" fill="#D4B475" />
          <circle cx="16" cy="18" r="9.5" fill="#CBD5DE" stroke="#F7F1E5" strokeWidth="1.5" />
          <path d="M16 12v12M10 18h12" stroke="#F7F1E5" strokeWidth="1.2" opacity="0.85" />
          <circle cx="12.8" cy="14" r="2" fill="#FFFFFF" opacity="0.65" />
        </svg>
      );

    case 'poinsettia':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M16 4l3.5 9.5L16 16l-3.5-2.5L16 4z" fill="#B41F2A" stroke="#E5CA94" strokeWidth="0.9" />
          <path d="M16 28l3.5-9.5L16 16l-3.5 2.5L16 28z" fill="#B41F2A" stroke="#E5CA94" strokeWidth="0.9" />
          <path d="M4 16l9.5-3.5L16 16l-2.5 3.5L4 16z" fill="#C4242E" stroke="#E5CA94" strokeWidth="0.9" />
          <path d="M28 16l-9.5-3.5L16 16l2.5 3.5L28 16z" fill="#C4242E" stroke="#E5CA94" strokeWidth="0.9" />
          <path d="M8 8l7 5-2 3-5-8zM24 8l-7 5 2 3 5-8zM8 24l7-5-2-3-5 8zM24 24l-7-5 2-3 5 8z" fill="#9E1B24" />
          <circle cx="16" cy="16" r="2.6" fill="#E5CA94" />
        </svg>
      );

    case 'pinecone':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M16 4v3" stroke="#D4B475" strokeWidth="1.6" strokeLinecap="round" />
          <ellipse cx="16" cy="17.5" rx="6.5" ry="9" fill="#80532C" stroke="#D4B475" strokeWidth="1.3" />
          <path d="M11 14c3 2 7 2 10 0M10 18.5c3.5 2 8.5 2 12 0M11.5 23c3 1.5 6 1.5 9 0" stroke="#E5CA94" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );

    case 'bell':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <circle cx="16" cy="6" r="2" stroke="#E5CA94" strokeWidth="1.5" />
          <path d="M10 17c0-4.5 2.5-8 6-8s6 3.5 6 8l2.5 4.5H7.5L10 17z" fill="#D4B475" stroke="#F7F1E5" strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="16" cy="24" r="2.3" fill="#B41F2A" stroke="#E5CA94" strokeWidth="1" />
        </svg>
      );

    case 'ribbon_bow':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M16 15C11 10 5 11 5 15.5S11 20 16 15z" fill="#B41F2A" stroke="#E5CA94" strokeWidth="1.2" />
          <path d="M16 15c5-5 11-4 11 .5S21 20 16 15z" fill="#B41F2A" stroke="#E5CA94" strokeWidth="1.2" />
          <path d="M14 16l-4 10M18 16l4 10" stroke="#B41F2A" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="16" cy="15" r="2.5" fill="#D4B475" />
        </svg>
      );

    case 'star':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path
            d="M16 4l3.3 7.2 7.8.9-5.8 5.4 1.6 7.8L16 21.4l-6.9 3.9 1.6-7.8-5.8-5.4 7.8-.9L16 4z"
            fill="#E5CA94"
            stroke="#FFF5DC"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="16" r="2.2" fill="#FFFDF6" />
        </svg>
      );

    case 'fairy_lights':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M5 13c6 7 16 7 22 0" stroke="#4D8A66" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="8" cy="16" r="2.3" fill="#FFD97D" stroke="#FFF4D2" strokeWidth="1" />
          <circle cx="16" cy="18.5" r="2.6" fill="#FFE699" stroke="#FFF4D2" strokeWidth="1" />
          <circle cx="24" cy="16" r="2.3" fill="#FFD97D" stroke="#FFF4D2" strokeWidth="1" />
          <circle cx="12" cy="11" r="1.4" fill="#FFD97D" opacity="0.8" />
          <circle cx="20" cy="11" r="1.4" fill="#FFD97D" opacity="0.8" />
        </svg>
      );

    case 'personalized_locket':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <circle cx="16" cy="6" r="2" stroke="#E5CA94" strokeWidth="1.4" />
          <circle cx="16" cy="17.5" r="8.5" fill="#F7F1E5" stroke="#D4B475" strokeWidth="2.4" />
          <path d="M16 21.2s-4-2.5-4-5a2.3 2.3 0 014-1.5 2.3 2.3 0 014 1.5c0 2.5-4 5-4 5z" fill="#B41F2A" />
        </svg>
      );

    case 'angel':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <ellipse cx="16" cy="5.5" rx="4.2" ry="1.3" stroke="#E5CA94" strokeWidth="1.4" />
          <circle cx="16" cy="10" r="2.6" fill="#F7F1E5" />
          <path d="M12.5 14c-3-1-6 1-5 4 2 .5 4-.5 5-2M19.5 14c3-1 6 1 5 4-2 .5-4-.5-5-2" stroke="#E5CA94" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M13 13.5h6l2.5 12h-11L13 13.5z" fill="#F7F1E5" stroke="#D4B475" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      );

    case 'candy_cane':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M13 26V12a5 5 0 0 1 10 0v2" stroke="#B41F2A" strokeWidth="4" strokeLinecap="round" />
          <path d="M13 22v-3M13 15v-2M20 8l2 2" stroke="#F7F1E5" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      );

    case 'snowflake_crystal':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M16 4v24M5.6 10l20.8 12M26.4 10L5.6 22" stroke="#F7F1E5" strokeWidth="2" strokeLinecap="round" />
          <circle cx="16" cy="16" r="3" fill="#E5CA94" />
        </svg>
      );

    case 'stocking':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M11 8h10v11l4 3a3.5 3.5 0 0 1-2.5 6H13a4 4 0 0 1-4-4V8z" fill="#B41F2A" stroke="#E5CA94" strokeWidth="1.2" />
          <rect x="9.5" y="6" width="13" height="4.5" rx="2" fill="#F7F1E5" />
        </svg>
      );

    case 'gift_box':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <rect x="6" y="13" width="20" height="14" rx="2" fill="#B41F2A" stroke="#E5CA94" strokeWidth="1.3" />
          <rect x="5" y="10" width="22" height="4.5" rx="1.2" fill="#C4242E" stroke="#E5CA94" strokeWidth="1.2" />
          <path d="M16 10v17M6 19h20" stroke="#E5CA94" strokeWidth="2" />
          <path d="M16 10c-2.5-3.5-6-2.5-5 0s3.5 0 5 0zm0 0c2.5-3.5 6-2.5 5 0s-3.5 0-5 0z" stroke="#E5CA94" strokeWidth="1.4" />
        </svg>
      );

    case 'gift_card':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <rect x="5" y="8" width="22" height="15" rx="2.5" fill="#F7F1E5" stroke="#B41F2A" strokeWidth="1.8" />
          <path d="M6 18h20" stroke="#D4B475" strokeWidth="2" />
          <circle cx="21" cy="18" r="2.8" fill="#B41F2A" stroke="#E5CA94" strokeWidth="1" />
          <path d="M9 12.5h9" stroke="#173828" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M10 26h12" stroke="#D4B475" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
};
