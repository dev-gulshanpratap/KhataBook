const iconProps = (size = 16, className = '') => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.9,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  className,
  'aria-hidden': 'true',
});

export const LedgerLogoIcon = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
    <rect width="28" height="28" rx="7" fill="rgba(201,162,39,0.18)" stroke="#C9A227" strokeWidth="1.5" />
    <path d="M8.5 7.5h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a1.5 1.5 0 0 1-1.5-1.5V9a1.5 1.5 0 0 1 1.5-1.5Z" fill="#C9A227" />
    <path d="M10.5 11.5h6M10.5 14.5h6M10.5 17.5h3.5" stroke="#0B2545" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export const DashboardIcon = (p) => (
  <svg {...iconProps(p.size, p.className)}>
    <rect x="3" y="3" width="7" height="7" rx="1.5" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" />
    <rect x="14" y="14" width="7" height="7" rx="1.5" />
  </svg>
);

export const UsersIcon = (p) => (
  <svg {...iconProps(p.size, p.className)}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

export const ExchangeIcon = (p) => (
  <svg {...iconProps(p.size, p.className)}>
    <path d="M7 10h14l-4-4" />
    <path d="M17 14H3l4 4" />
  </svg>
);

export const ReportIcon = (p) => (
  <svg {...iconProps(p.size, p.className)}>
    <path d="M3 3v18h18" />
    <path d="M7 15l4-4 3 3 5-6" />
  </svg>
);

export const PlusIcon = (p) => (
  <svg {...iconProps(p.size, p.className)}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const SearchIcon = (p) => (
  <svg {...iconProps(p.size, p.className)}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);

export const DownloadIcon = (p) => (
  <svg {...iconProps(p.size, p.className)}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <path d="M7 10l5 5 5-5M12 15V3" />
  </svg>
);

export const PrinterIcon = (p) => (
  <svg {...iconProps(p.size, p.className)}>
    <path d="M6 9V2h12v7" />
    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
    <rect x="6" y="14" width="12" height="8" rx="1" />
  </svg>
);

export const EditIcon = (p) => (
  <svg {...iconProps(p.size, p.className)}>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </svg>
);

export const TrashIcon = (p) => (
  <svg {...iconProps(p.size, p.className)}>
    <path d="M3 6h18" />
    <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
  </svg>
);

export const ArrowLeftIcon = (p) => (
  <svg {...iconProps(p.size, p.className)}>
    <path d="M19 12H5M12 19l-7-7 7-7" />
  </svg>
);

export const MessageIcon = (p) => (
  <svg {...iconProps(p.size, p.className)}>
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
  </svg>
);

export const CopyIcon = (p) => (
  <svg {...iconProps(p.size, p.className)}>
    <rect x="9" y="9" width="13" height="13" rx="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
);

export const CheckCircleIcon = (p) => (
  <svg {...iconProps(p.size, p.className)}>
    <circle cx="12" cy="12" r="9" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

export const AlertIcon = (p) => (
  <svg {...iconProps(p.size, p.className)}>
    <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
    <path d="M12 9v4M12 17h.01" />
  </svg>
);

export const RefreshIcon = (p) => (
  <svg {...iconProps(p.size, p.className)}>
    <path d="M21 12a9 9 0 1 1-2.64-6.36" />
    <path d="M21 3v6h-6" />
  </svg>
);

export const MoonIcon = (p) => (
  <svg {...iconProps(p.size, p.className)}>
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />
  </svg>
);

export const SunIcon = (p) => (
  <svg {...iconProps(p.size, p.className)}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
  </svg>
);

export const MenuIcon = (p) => (
  <svg {...iconProps(p.size, p.className)}>
    <path d="M4 6h16M4 12h16M4 18h16" />
  </svg>
);

export const CloseIcon = (p) => (
  <svg {...iconProps(p.size, p.className)}>
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
);

export const DatabaseIcon = (p) => (
  <svg {...iconProps(p.size, p.className)}>
    <ellipse cx="12" cy="5" rx="9" ry="3" />
    <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
    <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
  </svg>
);

export const WalletIcon = (p) => (
  <svg {...iconProps(p.size, p.className)}>
    <path d="M20 7H5a2 2 0 0 1 0-4h13v4" />
    <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1H5" />
    <circle cx="16.5" cy="14" r="1" fill="currentColor" />
  </svg>
);

export const TrendingUpIcon = (p) => (
  <svg {...iconProps(p.size, p.className)}>
    <path d="m22 7-8.5 8.5-5-5L2 17" />
    <path d="M16 7h6v6" />
  </svg>
);

export const TrendingDownIcon = (p) => (
  <svg {...iconProps(p.size, p.className)}>
    <path d="m22 17-8.5-8.5-5 5L2 7" />
    <path d="M16 17h6v-6" />
  </svg>
);

export const PhoneIcon = (p) => (
  <svg {...iconProps(p.size, p.className)}>
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92Z" />
  </svg>
);

export const PinIcon = (p) => (
  <svg {...iconProps(p.size, p.className)}>
    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
    <circle cx="12" cy="10" r="3" />
  </svg>
);
