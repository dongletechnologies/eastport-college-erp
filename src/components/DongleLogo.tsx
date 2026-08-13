import React from "react";

interface LogoProps {
  className?: string;
  size?: number;
}

export const EastportLogo: React.FC<LogoProps> = ({ className = "w-11 h-11", size }) => {
  return (
    <div 
      className={`inline-flex items-center justify-center shrink-0 overflow-hidden ${className}`}
      style={size ? { width: size, height: size } : undefined}
    >
      <svg
        viewBox="0 0 200 200"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full object-contain select-none"
      >
        {/* Navy Blue Background Shield/Card */}
        <rect width="200" height="200" rx="32" fill="#091836" />
        <rect x="6" y="6" width="188" height="188" rx="26" fill="none" stroke="#00A8FF" strokeWidth="2" opacity="0.3" />
        
        {/* Academic Crest / Shield Emblem */}
        <g transform="translate(40, 22)">
          {/* Outer Shield Outline */}
          <path
            d="M 60 10 L 110 30 V 75 C 110 105 60 130 60 130 C 60 130 10 105 10 75 V 30 Z"
            fill="#0F2854"
            stroke="#00A8FF"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          {/* Inner Shield Divider */}
          <path
            d="M 60 10 V 130"
            stroke="#00A8FF"
            strokeWidth="2"
            strokeDasharray="4 4"
            opacity="0.6"
          />
          {/* Laurel / Crown Star */}
          <polygon
            points="60,24 64,36 77,36 67,44 71,56 60,48 49,56 53,44 43,36 56,36"
            fill="#FFC700"
          />
          {/* Open Book of Knowledge */}
          <path
            d="M 32 68 C 42 64 54 64 60 67 C 66 64 78 64 88 68 V 98 C 78 94 66 94 60 97 C 54 94 42 94 32 98 Z"
            fill="#FFFFFF"
            stroke="#00A8FF"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M 60 67 V 97" stroke="#091836" strokeWidth="2" />
        </g>

        {/* Text 1: EASTPORT */}
        <text
          x="100"
          y="152"
          textAnchor="middle"
          fill="#FFFFFF"
          fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
          fontWeight="900"
          fontSize="20"
          letterSpacing="2.5"
        >
          EASTPORT
        </text>

        {/* Text 2: INTERNATIONAL COLLEGE */}
        <text
          x="100"
          y="172"
          textAnchor="middle"
          fill="#00A8FF"
          fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
          fontWeight="700"
          fontSize="8.5"
          letterSpacing="2.5"
        >
          INTERNATIONAL COLLEGE
        </text>
      </svg>
    </div>
  );
};

export const DongleLogo = EastportLogo;
export default EastportLogo;

