import type { SVGProps } from 'react';

export const Icons = {
  spade: (props: SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M12 2C9.486 2 4 8.5 4 12.5C4 15.14 5.292 17.514 7.25 19.126L7 22h10l-.25-2.874C18.708 17.514 20 15.14 20 12.5C20 8.5 14.514 2 12 2z" />
    </svg>
  ),
  heart: (props: SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5C2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3C19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  ),
  diamond: (props: SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M12 2L2 12l10 10l10-10L12 2z" />
    </svg>
  ),
  club: (props: SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M12 22a4.5 4.5 0 0 0 4.5-4.5c0-1.55-1.015-3.033-2.5-3.854a4.503 4.503 0 0 0-4 0C8.515 14.467 7.5 15.95 7.5 17.5A4.5 4.5 0 0 0 12 22zm0-13a4.5 4.5 0 0 0-4.5 4.5c0 .413.06.814.168 1.19a6.5 6.5 0 0 1 8.664 0A4.473 4.473 0 0 0 16.5 13.5a4.5 4.5 0 0 0-4.5-4.5zm-8 4.5a4.5 4.5 0 0 0 4.5 4.5 4.473 4.473 0 0 0 1.19-.168a6.5 6.5 0 0 1 0-8.664A4.5 4.5 0 0 0 4 13.5zm16 0a4.5 4.5 0 0 0-4.5-4.5 4.473 4.473 0 0 0-1.19.168a6.5 6.5 0 0 1 0 8.664A4.5 4.5 0 0 0 20 13.5z" />
    </svg>
  ),
};
