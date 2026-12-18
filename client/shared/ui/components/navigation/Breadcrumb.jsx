
import React, { useId } from "react";
import "./Breadcrumb3D.css";

const defaultItems = [
  { label: "হোম", href: "/" },
  { label: "ক্যাটাগরি", href: "/categories" },
  { label: "প্রোডাক্ট", href: "/products" },
  { label: "ডিটেইলস", href: null },
];

const firstPath = `
  M 14,6 H 138
  C 143,6 147,8 150,12
  L 164,27 C 167,30 167,34 164,37
  L 150,52 C 147,56 143,58 138,58
  H 14 C 8,58 4,54 4,48
  V 16 C 4,10 8,6 14,6 Z
`;

const nextPath = `
  M 10,6 H 138
  C 143,6 147,8 150,12
  L 164,27 C 167,30 167,34 164,37
  L 150,52 C 147,56 143,58 138,58
  H 10 C 5,58 3,53 7,49
  L 20,35 C 22,33 22,31 20,29
  L 7,15 C 3,11 5,6 10,6 Z
`;

function BreadcrumbStep({
  item,
  index,
  currentStep,
  gradientId,
}) {
  const isFirst = index === 0;
  const isCurrent = index === currentStep;
  const isDisabled = isCurrent || (!item.href && !item.onClick);

  const colorClass =
    index === 0
      ? "step-blue"
      : index === 1
      ? "step-cyan"
      : "step-light";

  const path = isFirst ? firstPath : nextPath;

  return (
    <a
      href={isDisabled ? undefined : item.href}
      onClick={(event) => {
        if (isDisabled || item.onClick) {
          event.preventDefault();
        }
        if (!isCurrent) item.onClick?.(event);
      }}
      className={`crumb-item ${colorClass} ${
        isCurrent ? "active" : ""
      }`}
      style={{ zIndex: Math.max(1, 10 - index) }}
      aria-current={isCurrent ? "page" : undefined}
      aria-disabled={isDisabled}
      tabIndex={isDisabled ? -1 : 0}
    >
      <svg
        className="crumb-svg"
        viewBox="0 0 175 64"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id={`${gradientId}-blue`}
            x1="0%"
            y1="0%"
            x2="0%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#2563eb" />
          </linearGradient>

          <linearGradient
            id={`${gradientId}-cyan`}
            x1="0%"
            y1="0%"
            x2="0%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#7dd3fc" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>

          <linearGradient
            id={`${gradientId}-light`}
            x1="0%"
            y1="0%"
            x2="0%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#eef8ff" />
            <stop offset="100%" stopColor="#d2ecfd" />
          </linearGradient>

          <filter
            id={`${gradientId}-shadow`}
            x="-20%"
            y="-20%"
            width="150%"
            height="160%"
          >
            <feDropShadow
              dx="-3"
              dy="6"
              stdDeviation="3.5"
              floodColor="#0f172a"
              floodOpacity="0.18"
            />
          </filter>
        </defs>

        <g filter={`url(#${gradientId}-shadow)`}>
          {[7, 5.2, 3.5, 1.8].map((offset, i) => (
            <path
              key={i}
              d={path}
              transform={`translate(${i * 1.5}, ${offset})`}
              className="extrude-layer"
            />
          ))}

          <path
            d={path}
            transform="translate(6, 0)"
            className="front-face"
            fill={`url(#${gradientId}-${isFirst ? "blue" : index === 1 ? "cyan" : "light"})`}
          />
        </g>
      </svg>

      <span className="crumb-text">
        {item.label}
      </span>
    </a>
  );
}

export default function Breadcrumb3D({
  items = defaultItems,
  currentStep = items.length - 1,
  className = "",
}) {
  const gradientId = useId().replace(/:/g, "");

  return (
    <nav
      aria-label="Breadcrumb"
      className={`breadcrumb-3d-wrap ${className}`}
    >
      {items.map((item, index) => (
        <BreadcrumbStep
          key={`${item.label}-${index}`}
          item={item}
          index={index}
          currentStep={currentStep}
          gradientId={gradientId}
        />
      ))}
    </nav>
  );
}
