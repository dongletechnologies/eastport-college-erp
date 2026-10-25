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
        viewBox="0 0 500 500"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full object-contain select-none"
      >
        <defs>
          <path id="eastportArcTop" d="M 60,250 A 190,190 0 1,1 440,250" fill="none" />
        </defs>

        {/* Circular White Badge Background */}
        <circle cx="250" cy="250" r="240" fill="#ffffff" stroke="#f59e0b" strokeWidth="6" />

        {/* Outer Navy Arc Text */}
        <text fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" fontWeight="900" fontSize="28" fill="#1b2a6b" letterSpacing="3.5">
          <textPath href="#eastportArcTop" startOffset="50%" textAnchor="middle">
            EASTPORT INTERNATIONAL TRAINING
          </textPath>
        </text>

        {/* Golden Laurel Wreath Left */}
        <g fill="#f59e0b">
          <path d="M 120 280 C 100 230 115 160 165 115 C 160 135 165 155 180 170 C 160 185 145 210 145 240 C 130 250 125 265 120 280 Z" />
          <path d="M 140 330 C 115 300 115 250 135 210 C 145 225 160 235 175 240 C 160 260 155 285 165 310 C 150 315 145 325 140 330 Z" />
          <path d="M 180 370 C 150 350 135 310 145 270 C 160 280 175 285 190 280 C 180 305 180 330 195 350 C 185 360 180 365 180 370 Z" />
          <path d="M 230 400 C 195 390 170 360 170 320 C 185 325 205 320 215 310 C 210 335 215 360 235 380 Z" />
        </g>

        {/* Golden Laurel Wreath Right */}
        <g fill="#f59e0b" transform="translate(500,0) scale(-1,1)">
          <path d="M 120 280 C 100 230 115 160 165 115 C 160 135 165 155 180 170 C 160 185 145 210 145 240 C 130 250 125 265 120 280 Z" />
          <path d="M 140 330 C 115 300 115 250 135 210 C 145 225 160 235 175 240 C 160 260 155 285 165 310 C 150 315 145 325 140 330 Z" />
          <path d="M 180 370 C 150 350 135 310 145 270 C 160 280 175 285 190 280 C 180 305 180 330 195 350 C 185 360 180 365 180 370 Z" />
          <path d="M 230 400 C 195 390 170 360 170 320 C 185 325 205 320 215 310 C 210 335 215 360 235 380 Z" />
        </g>

        {/* Graduation Mortarboard Cap */}
        <polygon points="250,130 330,155 250,180 170,155" fill="#1b2a6b" />
        <rect x="230" y="172" width="40" height="20" rx="4" fill="#1b2a6b" />
        <path d="M 315 162 L 315 200 L 310 205 L 320 205 Z" fill="#1b2a6b" />

        {/* Fountain Pen Nib */}
        <path d="M 250 195 L 280 230 L 265 305 L 235 305 L 220 230 Z" fill="#1b2a6b" />
        <circle cx="250" cy="245" r="5" fill="#ffffff" />
        <line x1="250" y1="250" x2="250" y2="305" stroke="#ffffff" strokeWidth="3" />

        {/* Open Book */}
        <path d="M 185 245 C 215 235 240 245 250 255 C 260 245 285 235 315 245 L 325 320 C 290 310 265 320 250 330 C 235 320 210 310 175 320 Z" fill="#ffffff" stroke="#1b2a6b" strokeWidth="8" strokeLinejoin="round" />
        <path d="M 190 260 C 215 252 238 260 248 268 M 252 268 C 262 260 285 252 310 260" fill="none" stroke="#1b2a6b" strokeWidth="5" />

        {/* Three Stars Below Book */}
        <polygon points="210,345 213,354 222,354 215,360 217,369 210,363 203,369 205,360 198,354 207,354" fill="#f59e0b" />
        <polygon points="250,340 254,352 266,352 256,360 260,372 250,364 240,372 244,360 234,352 246,352" fill="#f59e0b" />
        <polygon points="290,345 293,354 302,354 295,360 297,369 290,363 283,369 285,360 278,354 287,354" fill="#f59e0b" />

        {/* Bottom Banner Ribbon */}
        <path d="M 125 400 L 165 375 L 335 375 L 375 400 L 390 355 L 345 370 L 155 370 L 110 355 Z" fill="#152052" />
        <path d="M 155 370 Q 250 430 345 370 L 330 425 Q 250 480 170 425 Z" fill="#1b2a6b" />

        {/* Ribbon Text: COLLEGE */}
        <text x="250" y="420" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" fontWeight="900" fontSize="32" fill="#ffffff" textAnchor="middle" letterSpacing="4">
          COLLEGE
        </text>
      </svg>
    </div>
  );
};

export const DongleLogo = EastportLogo;
export default EastportLogo;
