const stroke = (size) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': 'true',
  focusable: 'false',
});

export function WhatsApp({ size = 20, className }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.35-.35.52-.53.17-.17.23-.3.35-.5.11-.19.06-.37-.01-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.87 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.34M12.05 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26C2.16 6.46 6.6 2.02 12.05 2.02c2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 6.99c0 5.45-4.43 9.89-9.88 9.89m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L0 24l6.31-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.9a11.82 11.82 0 0 0-3.48-8.41" />
    </svg>
  );
}

export function Search({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.6-3.6" />
    </svg>
  );
}

export function ChevronRight({ size = 16 }) {
  return (
    <svg {...stroke(size)}>
      <path d="m9 5 7 7-7 7" />
    </svg>
  );
}

export function ChevronLeft({ size = 16 }) {
  return (
    <svg {...stroke(size)}>
      <path d="m15 5-7 7 7 7" />
    </svg>
  );
}

export function ArrowRight({ size = 16 }) {
  return (
    <svg {...stroke(size)}>
      <path d="M4 12h15" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

export function ShieldCheck({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <path d="M12 3l7 3v5.5c0 4.4-3 7.6-7 9.5-4-1.9-7-5.1-7-9.5V6z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

export function Sparkles({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z" />
      <path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
    </svg>
  );
}

export function BadgeCheck({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <path d="M12 2.8l2.2 1.7 2.8-.2 1 2.6 2.4 1.4-.7 2.7.7 2.7-2.4 1.4-1 2.6-2.8-.2L12 21.2l-2.2-1.7-2.8.2-1-2.6-2.4-1.4.7-2.7-.7-2.7 2.4-1.4 1-2.6 2.8.2z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

export function Clock({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

export function Mail({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}

export function Phone({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <path d="M6.5 3h3l1.5 4-2 1.5a12 12 0 0 0 6.5 6.5L17 13l4 1.5v3A2.5 2.5 0 0 1 18.5 20C10.5 20 4 13.5 4 5.5A2.5 2.5 0 0 1 6.5 3" />
    </svg>
  );
}

export function Instagram({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17" cy="7" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function Facebook({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <path d="M14.5 8.5h2.5V5h-2.5A4 4 0 0 0 10.5 9v2H8v3.5h2.5V21H14v-6.5h2.5L17 11h-3V9.5c0-.6.3-1 1-1" />
    </svg>
  );
}

export function Close({ size = 20 }) {
  return (
    <svg {...stroke(size)}>
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

export function Check({ size = 16 }) {
  return (
    <svg {...stroke(size)}>
      <path d="m5 12.5 4.5 4.5L19 7" />
    </svg>
  );
}

export function CheckCircle({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 3 3 5-5" />
    </svg>
  );
}

export function Info({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <circle cx="12" cy="8" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function AlertTriangle({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <path d="M12 4l9 16H3z" />
      <path d="M12 10v4" />
      <circle cx="12" cy="17" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function Plus({ size = 16 }) {
  return (
    <svg {...stroke(size)}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function Trash({ size = 16 }) {
  return (
    <svg {...stroke(size)}>
      <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13" />
      <path d="M10 11v5M14 11v5" />
    </svg>
  );
}

export function Pencil({ size = 16 }) {
  return (
    <svg {...stroke(size)}>
      <path d="M4 20h4l10-10-4-4L4 16z" />
      <path d="m14 6 4 4" />
    </svg>
  );
}

export function Upload({ size = 22 }) {
  return (
    <svg {...stroke(size)}>
      <path d="M12 16V4" />
      <path d="m7 9 5-5 5 5" />
      <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
    </svg>
  );
}

export function ImageIcon({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="m4 17 5-5 4 4 3-3 4 4" />
    </svg>
  );
}

export function Package({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z" />
      <path d="m4 7.5 8 4.5 8-4.5M12 12v9" />
    </svg>
  );
}

export function Lock({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <rect x="4.5" y="10" width="15" height="10.5" rx="2.5" />
      <path d="M8 10V7.5a4 4 0 0 1 8 0V10" />
    </svg>
  );
}

export function Grid({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.6" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.6" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.6" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.6" />
    </svg>
  );
}

export function Tag({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <path d="M20 12.5 12.5 20a2 2 0 0 1-2.8 0L4 14.3V4h10.3l5.7 5.7a2 2 0 0 1 0 2.8" />
      <circle cx="8.5" cy="8.5" r="1.4" />
    </svg>
  );
}

export function Users({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
      <path d="M16 5.2a3.5 3.5 0 0 1 0 6.6M17.5 14.4a6.5 6.5 0 0 1 4 5.6" />
    </svg>
  );
}

export function TrendingUp({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <path d="M3 17l6-6 4 4 8-8" />
      <path d="M15 7h6v6" />
    </svg>
  );
}

export function Settings({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 14.5a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.3a2 2 0 1 1-4 0v-.2a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.9H3a2 2 0 1 1 0-4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.9-1.2V3a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.5 1" />
    </svg>
  );
}

export function LogOut({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
      <path d="M10 8l-4 4 4 4M6 12h10" />
    </svg>
  );
}

export function Home({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <path d="m4 10.5 8-6.5 8 6.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />
    </svg>
  );
}

export function Eye({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function EyeOff({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <path d="M3 3l18 18" />
      <path d="M10.6 6.1A9.6 9.6 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3 3.6M6.4 7.7A17 17 0 0 0 2.5 12S6 18 12 18a9 9 0 0 0 3.2-.6" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </svg>
  );
}

export function Filter({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <path d="M4 6h16M7 12h10M10 18h4" />
    </svg>
  );
}

export function MessageCircle({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <path d="M20 12a8 8 0 1 1-3.4-6.5" />
      <path d="M20 4v5h-5" />
      <path d="M8 12h.01M12 12h.01M16 12h.01" />
    </svg>
  );
}

export function Receipt({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" />
      <path d="M9 8h6M9 12h6" />
    </svg>
  );
}

export function Store({ size = 18 }) {
  return (
    <svg {...stroke(size)}>
      <path d="M4 9v11h16V9" />
      <path d="M3 9l2-5h14l2 5z" />
      <path d="M9 20v-6h6v6" />
    </svg>
  );
}
