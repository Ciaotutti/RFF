import { Users, Clock, CalendarDays, AlertTriangle, ArrowRight } from "lucide-react";

const stats = [
  {
    icon: Users,
    value: 12,
    label: "Traders",
    action: "View all",
    color: "text-indigo-600",
    bgColor: "bg-indigo-50",
    borderColor: "border-indigo-200",
    hoverBg: "hover:bg-indigo-50",
  },
  {
    icon: Clock,
    value: 3,
    label: "Pending",
    action: "Review",
    color: "text-amber-600",
    bgColor: "bg-amber-50",
    borderColor: "border-amber-200",
    hoverBg: "hover:bg-amber-50",
  },
  {
    icon: CalendarDays,
    value: 4,
    label: "Events",
    action: "Schedule",
    color: "text-emerald-600",
    bgColor: "bg-emerald-50",
    borderColor: "border-emerald-200",
    hoverBg: "hover:bg-emerald-50",
  },
  {
    icon: AlertTriangle,
    value: 2,
    label: "Alerts",
    action: "Resolve",
    color: "text-red-600",
    bgColor: "bg-red-50",
    borderColor: "border-red-200",
    hoverBg: "hover:bg-red-50",
  },
];

export default function Interaction() {
  return (
    <div className="w-full max-w-[420px] mx-auto p-4 font-sans">
      <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-3">
        V2: Interaction &amp; Affordance
      </p>

      <div className="grid grid-cols-2 gap-2.5">
        {stats.map((s) => (
          <button
            key={s.label}
            className={`group relative rounded-xl border ${s.borderColor} ${s.bgColor} p-3.5 text-left transition-all duration-150 ${s.hoverBg} hover:shadow-md active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-500`}
            style={{ minHeight: 96 }}
          >
            <div className="flex items-start justify-between mb-2">
              <div
                className={`h-9 w-9 rounded-lg bg-white/80 border ${s.borderColor} flex items-center justify-center shadow-sm`}
              >
                <s.icon className={`h-4.5 w-4.5 ${s.color}`} />
              </div>
            </div>

            <div className={`text-2xl font-bold ${s.color} leading-none`}>
              {s.value}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">{s.label}</p>

            <div
              className={`flex items-center gap-1 mt-2 text-[11px] font-medium ${s.color} opacity-70 group-hover:opacity-100 transition-opacity`}
            >
              {s.action}
              <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>
        ))}
      </div>

      <p className="text-[11px] text-slate-400 mt-3 leading-relaxed">
        <strong>Tradeoff:</strong> Each stat is an obvious, tappable card with
        explicit action labels and generous touch targets (96px+). Every element
        screams &ldquo;tap me.&rdquo; Cost: takes more vertical space and treats
        all stats equally — no priority signal.
      </p>
    </div>
  );
}
