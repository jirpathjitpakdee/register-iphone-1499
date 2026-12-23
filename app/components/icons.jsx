function baseProps(props) {
  return {
    xmlns: "http://www.w3.org/2000/svg",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    ...props,
  };
}

export function IconPause(props) {
  return (
    <svg {...baseProps(props)}>
      <path d="M9 5v14M15 5v14" />
    </svg>
  );
}

export function IconPlay(props) {
  return (
    <svg {...baseProps(props)}>
      <path d="m8 5 11 7-11 7V5Z" />
    </svg>
  );
}

export function IconCheck(props) {
  return (
    <svg {...baseProps(props)}>
      <path d="m5 12.5 4.2 4.2L19 7" />
    </svg>
  );
}

export function IconShield(props) {
  return (
    <svg {...baseProps(props)}>
      <path d="M12 3 5 6v5c0 4.4 2.9 8.2 7 10 4.1-1.8 7-5.6 7-10V6l-7-3Z" />
      <path d="m9 12 2.1 2.1L15.2 10" />
    </svg>
  );
}

export function IconPhone(props) {
  return (
    <svg {...baseProps(props)}>
      <rect x="6.5" y="2.8" width="11" height="18.4" rx="2.6" />
      <path d="M10.2 5.6h3.6M11 18.2h2" />
    </svg>
  );
}

export function IconWallet(props) {
  return (
    <svg {...baseProps(props)}>
      <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H17a2 2 0 0 1 2 2v1" />
      <rect x="4" y="7.5" width="16" height="11.5" rx="2.5" />
      <path d="M15.2 13.2h1.3" />
    </svg>
  );
}

export function IconCalendar(props) {
  return (
    <svg {...baseProps(props)}>
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M8 3.5V6M16 3.5V6M3.5 9.5h17M8 13.5h.01M12 13.5h.01M16 13.5h.01M8 17h.01M12 17h.01" />
    </svg>
  );
}

export function IconClock(props) {
  return (
    <svg {...baseProps(props)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 1.8" />
    </svg>
  );
}

export function IconMapPin(props) {
  return (
    <svg {...baseProps(props)}>
      <path d="M12 21s6.2-5.1 6.2-10.1A6.2 6.2 0 0 0 5.8 10.9C5.8 15.9 12 21 12 21Z" />
      <circle cx="12" cy="10.6" r="2.1" />
    </svg>
  );
}

export function IconSparkles(props) {
  return (
    <svg {...baseProps(props)}>
      <path d="M12 3.5 13.7 9l5.5 1.7-5.5 1.7L12 17.9l-1.7-5.5L4.8 10.7 10.3 9 12 3.5Z" />
      <path d="m18.5 15.5.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2Z" />
    </svg>
  );
}

export function IconArrowRight(props) {
  return (
    <svg {...baseProps(props)}>
      <path d="M5 12h14M13.5 6.5 19 12l-5.5 5.5" />
    </svg>
  );
}

export function IconChevronDown(props) {
  return (
    <svg {...baseProps(props)}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function IconMenu(props) {
  return (
    <svg {...baseProps(props)}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

export function IconClose(props) {
  return (
    <svg {...baseProps(props)}>
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

export function IconInfo(props) {
  return (
    <svg {...baseProps(props)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5M12 8h.01" />
    </svg>
  );
}

export function IconDocument(props) {
  return (
    <svg {...baseProps(props)}>
      <path d="M7 3.5h7l4 4v13H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z" />
      <path d="M14 3.5v4h4M8.5 12h7M8.5 15.5h5" />
    </svg>
  );
}

export function IconIdCard(props) {
  return (
    <svg {...baseProps(props)}>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <circle cx="8.5" cy="11" r="1.6" />
      <path d="M5.8 15.4c.5-1.2 1.6-1.9 2.7-1.9s2.2.7 2.7 1.9M14 10h4M14 13.5h4" />
    </svg>
  );
}

export function IconLock(props) {
  return (
    <svg {...baseProps(props)}>
      <rect x="5" y="10" width="14" height="10" rx="2.5" />
      <path d="M8 10V7.5a4 4 0 0 1 8 0V10M12 14v2.5" />
    </svg>
  );
}

export function IconCopy(props) {
  return (
    <svg {...baseProps(props)}>
      <rect x="8" y="8" width="11" height="11" rx="2" />
      <path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8" />
    </svg>
  );
}

export function IconPercent(props) {
  return (
    <svg {...baseProps(props)}>
      <path d="M18.5 5.5 5.5 18.5" />
      <circle cx="7.8" cy="7.8" r="2.3" />
      <circle cx="16.2" cy="16.2" r="2.3" />
    </svg>
  );
}

export function IconPackage(props) {
  return (
    <svg {...baseProps(props)}>
      <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
      <path d="m4 7.5 8 4.5 8-4.5M12 12v9M8 5.2l8 4.6" />
    </svg>
  );
}

export function IconTag(props) {
  return (
    <svg {...baseProps(props)}>
      <path d="M20 12.5 12.5 20a1.8 1.8 0 0 1-2.6 0L4 14.1V4h10.1l5.9 5.9a1.8 1.8 0 0 1 0 2.6Z" />
      <circle cx="8.5" cy="8.5" r="1.3" />
    </svg>
  );
}
