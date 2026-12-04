import React from 'react';
import type { SVGProps } from 'react';

// One outline icon set (Tabler geometry, MIT), drawn at a single stroke weight.
const PATHS: Record<string, string[]> = {
  home: ['M5 12H3l9-9 9 9h-2', 'M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7', 'M9 21v-6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v6'],
  markets: ['M4 19h16', 'M4 15l4-6 4 2 4-5 4 4'],
  plus: ['M12 5v14', 'M5 12h14'],
  user: ['M8 7a4 4 0 1 0 8 0 4 4 0 0 0-8 0', 'M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2'],
  stats: ['M3 13a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z', 'M15 9a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1z', 'M9 5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1z'],
  info: ['M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0', 'M12 9h.01', 'M11 12h1v4h1'],
  menu: ['M4 6h16', 'M4 12h16', 'M4 18h16'],
  more: ['M5 12h.01', 'M12 12h.01', 'M19 12h.01'],
  close: ['M18 6 6 18', 'M6 6l12 12'],
  logout: ['M14 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-2', 'M9 12h12l-3-3', 'M18 15l3-3'],
  login: ['M15 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-2', 'M21 12H8l3-3', 'M11 15l-3-3'],
  coin: ['M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0', 'M14.8 9A2 2 0 0 0 13 8h-2a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4h-2a2 2 0 0 1-1.8-1', 'M12 7v10'],
  sun: ['M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0', 'M3 12h1m8-9v1m8 8h1m-9 8v1M5.6 5.6l.7.7m12.1-.7-.7.7m0 11.4.7.7m-12.1-.7-.7.7'],
  moon: ['M12 3h.4a7.5 7.5 0 0 0 8.6 9.8A9 9 0 1 1 12 3z'],
  monitor: ['M3 5a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z', 'M7 20h10', 'M9 16v4', 'M15 16v4'],
  search: ['M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0', 'M21 21l-6-6'],
  chevronDown: ['M6 9l6 6 6-6'],
  chevronRight: ['M9 6l6 6-6 6'],
  chevronLeft: ['M15 6l-6 6 6 6'],
  arrowLeft: ['M5 12h14', 'M5 12l6 6', 'M5 12l6-6'],
  bell: ['M10 5a2 2 0 1 1 4 0 7 7 0 0 1 4 6v3a4 4 0 0 0 2 3H4a4 4 0 0 0 2-3v-3a7 7 0 0 1 4-6', 'M9 17v1a3 3 0 0 0 6 0v-1'],
  shield: ['M12 3a12 12 0 0 0 8.5 3A12 12 0 0 1 12 21 12 12 0 0 1 3.5 6 12 12 0 0 0 12 3'],
  settings: ['M10.3 4.3c.4-1.8 3-1.8 3.4 0a1.7 1.7 0 0 0 2.6 1.1c1.5-.9 3.3.8 2.4 2.4a1.7 1.7 0 0 0 1 2.5c1.8.5 1.8 3 0 3.4a1.7 1.7 0 0 0-1 2.6c.9 1.5-.9 3.3-2.4 2.4a1.7 1.7 0 0 0-2.6 1c-.4 1.8-3 1.8-3.4 0a1.7 1.7 0 0 0-2.5-1c-1.6.9-3.3-.9-2.4-2.4a1.7 1.7 0 0 0-1.1-2.6c-1.8-.4-1.8-2.9 0-3.4a1.7 1.7 0 0 0 1.1-2.5c-.9-1.6.8-3.3 2.4-2.4 1 .6 2.3 0 2.5-1.1z', 'M9 12a3 3 0 1 0 6 0 3 3 0 0 0-6 0'],
  poll: ['M4 4h6v6H4z', 'M14 4h6v6h-6z', 'M4 14h6v6H4z', 'M17 14v6', 'M14 17h6'],
  lock: ['M5 13a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z', 'M11 16a1 1 0 1 0 2 0 1 1 0 0 0-2 0', 'M8 11V7a4 4 0 1 1 8 0v4'],
  external: ['M12 6H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6', 'M11 13l9-9', 'M15 4h5v5'],
  users: ['M5 7a4 4 0 1 0 8 0 4 4 0 0 0-8 0', 'M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2', 'M16 3.1a4 4 0 0 1 0 7.8', 'M21 21v-2a4 4 0 0 0-3-3.9'],
  clock: ['M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0', 'M12 7v5l3 3'],
  check: ['M5 12l5 5L20 7'],
  chevron: ['M6 9l6 6 6-6'],
  alert: ['M12 9v4', 'M10.4 3.9 2.2 18a1.9 1.9 0 0 0 1.6 2.8h16.4a1.9 1.9 0 0 0 1.6-2.8L13.6 3.9a1.9 1.9 0 0 0-3.2 0z', 'M12 16h.01'],
  github: ['M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21'],
  layers: ['M12 4 4 8l8 4 8-4-8-4', 'M4 12l8 4 8-4', 'M4 16l8 4 8-4'],
  key: ['M16.6 3.8l3.6 3.6a2.9 2.9 0 0 1 0 4.1l-2.6 2.6a2.9 2.9 0 0 1-4.1 0l-.3-.3-6.6 6.6a2 2 0 0 1-1.2.6H4a1 1 0 0 1-1-1v-1.2a2 2 0 0 1 .6-1.4l.4-.4h2v-2h2v-2l2.1-2.1-.3-.3a2.9 2.9 0 0 1 0-4.1l2.6-2.6a2.9 2.9 0 0 1 4.1 0z', 'M15 9h.01'],
  edit: ['M4 20h4L18.5 9.5a2.8 2.8 0 0 0-4-4L4 16v4', 'M13.5 6.5l4 4'],
  smile: ['M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0', 'M9 10h.01', 'M15 10h.01', 'M9.5 15a3.5 3.5 0 0 0 5 0'],
  link: ['M9 15l6-6', 'M11 6l.5-.5a4.9 4.9 0 0 1 7 7l-.5.5', 'M13 18l-.4.5a5 5 0 0 1-7.1-7l.5-.5'],
  trophy: ['M8 21h8', 'M12 17v4', 'M7 4h10', 'M17 4v8a5 5 0 0 1-10 0V4', 'M5 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4', 'M19 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4'],
  landmark: ['M3 21h18', 'M5 18h14', 'M6 18v-7', 'M10 18v-7', 'M14 18v-7', 'M18 18v-7', 'M12 3l9 5H3z'],
  cpu: ['M6 6h12v12H6z', 'M10 10h4v4h-4z', 'M9 3v3', 'M15 3v3', 'M9 18v3', 'M15 18v3', 'M3 9h3', 'M3 15h3', 'M18 9h3', 'M18 15h3'],
  film: ['M4 4h16v16H4z', 'M8 4v16', 'M16 4v16', 'M4 9h4', 'M4 15h4', 'M16 9h4', 'M16 15h4'],
  flask: ['M9 3h6', 'M10 3v6.5L4.6 18.4A1.75 1.75 0 0 0 6.1 21h11.8a1.75 1.75 0 0 0 1.5-2.6L14 9.5V3', 'M7.5 15h9'],
  trend: ['M3 17l6-6 4 4 8-8', 'M15 7h6v6'],
  gamepad: ['M7 7h10a5 5 0 0 1 0 10c-1.6 0-2.4-1.5-3.5-2h-3c-1.1.5-1.9 2-3.5 2A5 5 0 0 1 7 7z', 'M7 10v4', 'M5 12h4', 'M15.5 11h.01', 'M17.5 13h.01'],
  spark: ['M12 3v4', 'M12 17v4', 'M3 12h4', 'M17 12h4', 'M6 6l2.5 2.5', 'M15.5 15.5L18 18', 'M18 6l-2.5 2.5', 'M8.5 15.5L6 18'],
  globe: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M3.6 9h16.8', 'M3.6 15h16.8', 'M12 3a14 14 0 0 1 0 18', 'M12 3a14 14 0 0 0 0 18'],
  heart: ['M19.5 12.6L12 20l-7.5-7.4A4.9 4.9 0 0 1 12 6a4.9 4.9 0 0 1 7.5 6.6z'],
  share: ['M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7', 'M12 3v12', 'M7 8l5-5 5 5'],
  flame: ['M12 21c-4 0-7-2.7-7-6.5 0-3.3 2.5-5.2 3.8-7.5.5 1.6 1.4 2.6 2.4 3C11 7 12.5 4.6 14 3c.4 2.7 5 5.3 5 11.5 0 3.8-3 6.5-7 6.5z'],
  bolt: ['M13 2L4 14h7l-1 8 9-12h-7z'],
  arrowUp: ['M12 19V5', 'M6 11l6-6 6 6'],
  arrowDown: ['M12 5v14', 'M6 13l6 6 6-6'],
  grid: ['M4 4h7v7H4z', 'M13 4h7v7h-7z', 'M4 13h7v7H4z', 'M13 13h7v7h-7z'],
  message: ['M4 5h16v11H8l-4 4z'],
};

// `name` stays a string: callers pass topic and navigation icon names held as data, and an unknown name renders nothing.
interface IconProps extends SVGProps<SVGSVGElement> {
  name: string;
  size?: number | string;
  strokeWidth?: number | string;
  className?: string;
  title?: string;
}

const Icon = ({ name, size = 20, strokeWidth = 1.75, className = '', title, ...rest }: IconProps) => {
  const paths = PATHS[name];
  if (!paths) return null;
  return (
    <svg
      xmlns='http://www.w3.org/2000/svg'
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth={strokeWidth}
      strokeLinecap='round'
      strokeLinejoin='round'
      className={`shrink-0 ${className}`}
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      focusable='false'
      {...rest}
    >
      {title && <title>{title}</title>}
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
};

export default Icon;
