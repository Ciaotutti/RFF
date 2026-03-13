import { Users, Clock, CalendarDays, AlertTriangle } from "lucide-react";

const stats = [
  {
    icon: Users,
    value: 12,
    label: "Total Traders",
    description: "Registered traders in your markets",
    color: "text-slate-900",
    iconColor: "text-indigo-700",
    bgColor: "bg-indigo-100",
    href: "/organiser/traders",
  },
  {
    icon: Clock,
    value: 3,
    label: "Pending Approvals",
    description: "Documents awaiting your review",
    color: "text-slate-900",
    iconColor: "text-amber-700",
    bgColor: "bg-amber-100",
    href: "/organiser/approvals",
  },
  {
    icon: CalendarDays,
    value: 4,
    label: "Upcoming Events",
    description: "Scheduled in the next 30 days",
    color: "text-slate-900",
    iconColor: "text-emerald-700",
    bgColor: "bg-emerald-100",
    href: "/organiser/events",
  },
  {
    icon: AlertTriangle,
    value: 2,
    label: "Compliance Alerts",
    description: "Expired or expiring documents",
    color: "text-slate-900",
    iconColor: "text-red-700",
    bgColor: "bg-red-100",
    href: "/organiser/approvals",
  },
];

export default function Accessibility() {
  return (
    <div className="w-full max-w-[420px] mx-auto p-4 font-sans">
      <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-3">
        V3: Accessibility &amp; Readability
      </p>

      <div className="space-y-2">
        {stats.map((s) => (
          <a
            key={s.label}
            href={s.href}
            role="link"
            aria-label={`${s.label}: ${s.value}. ${s.description}`}
            className="group flex items-center gap-4 rounded-xl border-2 border-slate-200 bg-white p-4 hover:border-slate-300 hover:bg-slate-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-500"
            style={{ minHeight: 72 }}
          >
            <div
              className={`h-12 w-12 rounded-xl ${s.bgColor} flex items-center justify-center shrink-0`}
            >
              <s.icon className={`h-6 w-6 ${s.iconColor}`} aria-hidden="true" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-baseline gap-2">
                <span
                  className="text-2xl font-bold text-slate-900 leading-none"
                  style={{ fontVariantNumeric: "tabular-nums" }}
                >
                  {s.value}
                </span>
                <span className="text-sm font-semibold text-slate-700">
                  {s.label}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-snug">
                {s.description}
              </p>
            </div>

            <svg
              className="h-5 w-5 text-slate-300 shrink-0 group-hover:text-slate-500 transition-colors"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M8.25 4.5l7.5 7.5-7.5 7.5"
              />
            </svg>
          </a>
        ))}
      </div>

      <p className="text-[11px] text-slate-400 mt-3 leading-relaxed">
        <strong>Tradeoff:</strong> Full labels, descriptions, 24px+ numbers with
        tabular figures, high-contrast colours (WCAG AAA), large touch targets
        (72px), visible focus rings, and ARIA labels. Cost: the vertical list
        takes significantly more space, pushing other content below the fold.
      </p>
    </div>
  );
}
