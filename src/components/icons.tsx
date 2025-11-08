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
      <path d="M12.02 2.01C9.48 2.01 7.4 4.1 7.4 6.64s2.08 4.63 4.62 4.63 4.64-2.09 4.64-4.63-2.1-4.63-4.64-4.63zM6.16 9.32c-2.55 0-4.62 2.08-4.62 4.63s2.07 4.64 4.62 4.64 4.63-2.09 4.63-4.64-2.08-4.63-4.63-4.63zm11.7 0c-2.54 0-4.62 2.08-4.62 4.63s2.08 4.64 4.62 44 4.63-2.09 4.63-4.64-2.08-4.63-4.63-4.63zM10.14 11.23l-.26 10.76h4.28l-.23-10.76c-1.26.65-2.69.65-3.79 0z"/>
    </svg>
  ),
};
