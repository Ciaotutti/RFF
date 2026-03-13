import { Users, Clock, CalendarDays, AlertTriangle, ChevronRight } from "lucide-react";

const stats = [
  {
    icon: Clock,
    value: 3,
    label: "Pending Approvals",
    color: "text-amber-600",
    bgColor: "bg-amber-100",
    ringColor: "ring-amber-200",
    urgent: true,
    href: "/organiser/approvals",
  },
  {
    icon: AlertTriangle,
    value: 2,
    label: "Compliance Alerts",
    color: "text-red-600",
    bgColor: "bg-red-100",
    ringColor: "ring-red-200",
    urgent: true,
    href: "/organiser/approvals",
  },
  {
    icon: Users,
    value: 12,
    label: "Total Traders",
    color: "text-slate-500",
    bgColor: "bg-slate-100",
    ringColor: "ring-slate-200",
    urgent: false,
    href: "/organiser/traders",
  },
  {
    icon: CalendarDays,
    value: 4,
    label: "Upcoming Events",
    color: "text-slate-500",
    bgColor: "bg-slate-100",
    ringColor: "ring-slate-200",
    urgent: false,
    href: "/organiser/events",
  },
];

export default function Hierarchy() {
  return (
    <div className="w-full max-w-[420px] mx-auto p-4 font-sans">
      <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-3">
        V1: Information Hierarchy
      </p>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        {/* Urgent row — large, prominent */}
        <div className="grid grid-cols-2 divide-x divide-slate-200 border-b border-slate-200">
          {stats
            .filter((s) => s.urgent)
            .map((s) => (
              <a
                key={s.label}
                href={s.href}
                className="group p-4 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-2 mb-2">
                  <div
                    className={`h-8 w-8 rounded-full ${s.bgColor} ring-2 ${s.ringColor} flex items-center justify-center`}
                  >
                    <s.icon className={`h-4 w-4 ${s.color}`} />
                  </div>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-300 ml-auto group-hover:text-slate-500 transition-colors" />
                </div>
                <div className={`text-2xl font-bold ${s.color} leading-none`}>
                  {s.value}
                </div>
                <p className="text-xs font-medium text-slate-500 mt-1">
                  {s.label}
                </p>
              </a>
            ))}
        </div>

        {/* Secondary row — smaller, quieter */}
        <div className="grid grid-cols-2 divide-x divide-slate-200 bg-slate-50/50">
          {stats
            .filter((s) => !s.urgent)
            .map((s) => (
              <a
                key={s.label}
                href={s.href}
                className="group px-4 py-3 hover:bg-slate-100/50 transition-colors flex items-center gap-2.5"
              >
                <s.icon className={`h-4 w-4 ${s.color} shrink-0`} />
                <div className="min-w-0">
                  <span className="text-base font-semibold text-slate-700 leading-none">
                    {s.value}
                  </span>
                  <p className="text-[11px] text-slate-400 leading-tight mt-0.5 truncate">
                    {s.label}
                  </p>
                </div>
              </a>
            ))}
        </div>
      </div>

      <p className="text-[11px] text-slate-400 mt-3 leading-relaxed">
        <strong>Tradeoff:</strong> Urgent stats (pending, alerts) are visually
        dominant; stable stats (traders, events) are de-emphasised. This guides
        the eye to what needs action first, but secondary stats may feel hidden.
      </p>
    </div>
  );
}
