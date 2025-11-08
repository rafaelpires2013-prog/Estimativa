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
      <path d="M12 2c-2.48 0-4.5 2.02-4.5 4.5 0 .88.26 1.69.7 2.37C6.09 8.2 4.5 7.03 4.5 5.5c0-1.28.83-2.36 1.95-2.82C5.6 3.2 5 4.04 5 5c0 1.65 1.35 3 3 3s3-1.35 3-3c0-.96-.6-1.8-1.45-2.32C10.67 3.14 11.32 3.5 12 3.5s1.33-.36 1.95-.82C15.07 3.14 16 4.22 16 5.5c0 1.53-1.59 2.7-3.7 3.37.44-.68.7-1.49.7-2.37C16.5 4.02 14.48 2 12 2zm-1 10h2v10h-2zM4.5 9.5c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3zm15 0c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/>
    </svg>
  ),
};
