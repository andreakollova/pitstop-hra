import React, { useState } from 'react';

interface F1LogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const F1_LOGO_URL = 'https://1000logos.net/wp-content/uploads/2021/06/F1-logo.png';

export const F1Logo: React.FC<F1LogoProps> = ({ size = 'md', className = '' }) => {
  const [imgError, setImgError] = useState(false);

  const dimensions =
    size === 'sm'
      ? 'h-6 w-auto'
      : size === 'lg'
      ? 'h-14 w-auto'
      : 'h-8 w-auto';

  if (!imgError) {
    return (
      <img
        src={F1_LOGO_URL}
        alt="Formula 1 Logo"
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${dimensions} object-contain select-none ${className}`}
      />
    );
  }

  // Resilient SVG fallback if external image cannot be reached
  return (
    <svg
      viewBox="0 0 120 30"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="F1 Logo"
      className={`${dimensions} ${className}`}
    >
      <path
        d="M16.5 2H82L74.8 9.2H20.4C17.2 9.2 15.1 10.6 13.3 12.4L2.4 23.3L0 20.9L11.2 9.7C14.1 6.8 18.2 2 16.5 2Z"
        fill="#E10600"
      />
      <path
        d="M20.2 2H82L74.8 9.2H22.2C18.8 9.2 16.5 10.7 14.3 12.9L1.8 25.4L0 23.6L11.8 11.8C14.7 8.9 17.5 2 20.2 2Z"
        fill="#E10600"
      />
      <path
        d="M23.5 12.6H69.5L62.6 19.5H26.8C24.2 19.5 22.4 20.6 20.8 22.2L15 28H6.5L14.5 20C17.6 16.9 20.2 12.6 23.5 12.6Z"
        fill="#E10600"
      />
      <path d="M86.5 2H99.2L73.2 28H60.5L86.5 2Z" fill="#E10600" />
      <path d="M103.5 2H112L86 28H77.5L103.5 2Z" fill="#F8FAFC" fillOpacity="0.92" />
    </svg>
  );
};
