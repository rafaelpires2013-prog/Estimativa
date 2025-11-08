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
      <path d="M15.9,7.8C15.9,5,13.8,3,11.5,3S7.1,5,7.1,7.8c0,1.9,1,3.6,2.5,4.5c-2.3-0.6-4.4,0.9-4.4,3.2c0,2.6,2.1,4.7,4.7,4.7s4.7-2.1,4.7-4.7c0-2.3-2-3.9-4.4-3.2C14.9,11.4,15.9,9.7,15.9,7.8z M11,13.8h1v8h-1V13.8z M4.1,11.5c-1.8,0-3.3,1.5-3.3,3.3s1.5,3.3,3.3,3.3s3.3-1.5,3.3-3.3S5.9,11.5,4.1,11.5z M18.9,11.5c-1.8,0-3.3,1.5-3.3,3.3s1.5,3.3,3.3,3.3s3.3-1.5,3.3-3.3S20.7,11.5,18.9,11.5z"/>
    </svg>
  ),
};
