import { Link, useLocation } from "wouter";
import { 
  ClipboardCheck, 
  ClipboardX, 
  Users, 
  Camera, 
  BookOpen, 
  LayoutDashboard,
  Menu,
  X,
  LogOut,
  Sun,
  ChevronRight
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

const navItems = [
  { href: "/market-manager", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/market-manager/opening", icon: ClipboardCheck, label: "Opening Checks" },
  { href: "/market-manager/closing", icon: ClipboardX, label: "Closing Checks" },
  { href: "/market-manager/traders", icon: Users, label: "Trader Check-In" },
  { href: "/market-manager/photos", icon: Camera, label: "Site Photos" },
  { href: "/market-manager/diary", icon: BookOpen, label: "Site Diary" },
];

export default function MarketManagerLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentDate = new Date().toLocaleDateString('en-GB', { 
    weekday: 'long', 
    day: 'numeric', 
    month: 'long', 
    year: 'numeric' 
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50/30">
      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-white/80 backdrop-blur-xl border-b border-slate-200/60 z-50 px-4 flex items-center justify-between">
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={() => setSidebarOpen(true)}
          data-testid="button-mobile-menu"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
            <Sun className="h-4 w-4 text-white" />
          </div>
          <span className="font-semibold text-slate-900">Market Manager</span>
        </div>
        <Avatar className="h-8 w-8">
          <AvatarFallback className="bg-emerald-100 text-emerald-700 text-sm">JD</AvatarFallback>
        </Avatar>
      </div>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="lg:hidden fixed inset-0 bg-black/50 z-50"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed top-0 left-0 h-full w-72 bg-white/90 backdrop-blur-xl border-r border-slate-200/60 z-50
        transform transition-transform duration-300 ease-out
        lg:translate-x-0
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-6 border-b border-slate-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/25">
                  <Sun className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h1 className="font-bold text-lg text-slate-900 tracking-tight">Market Manager</h1>
                  <p className="text-xs text-slate-500">Event Operations</p>
                </div>
              </div>
              <Button 
                variant="ghost" 
                size="icon" 
                className="lg:hidden"
                onClick={() => setSidebarOpen(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
          </div>

          {/* Current Market */}
          <div className="px-4 py-4">
            <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100">
              <p className="text-xs font-medium text-emerald-600 uppercase tracking-wide mb-1">Today's Market</p>
              <p className="font-semibold text-slate-900">Camden Sunday Market</p>
              <p className="text-sm text-slate-600 mt-1">{currentDate}</p>
              <Badge className="mt-2 bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
                Open
              </Badge>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-2 space-y-1">
            {navItems.map((item) => {
              const isActive = location === item.href || 
                (item.href !== "/market-manager" && location.startsWith(item.href));
              return (
                <Link key={item.href} href={item.href}>
                  <a 
                    className={`
                      flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200
                      ${isActive 
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/25' 
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }
                    `}
                    data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <item.icon className={`h-5 w-5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    {item.label}
                    {isActive && <ChevronRight className="h-4 w-4 ml-auto" />}
                  </a>
                </Link>
              );
            })}
          </nav>

          {/* User */}
          <div className="p-4 border-t border-slate-100">
            <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer">
              <Avatar className="h-10 w-10">
                <AvatarFallback className="bg-gradient-to-br from-emerald-400 to-teal-500 text-white font-semibold">
                  JD
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-slate-900 truncate">Jamie Davies</p>
                <p className="text-xs text-slate-500">Event Manager</p>
              </div>
              <Button variant="ghost" size="icon" className="shrink-0" data-testid="button-logout">
                <LogOut className="h-4 w-4 text-slate-400" />
              </Button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="lg:pl-72 pt-16 lg:pt-0 min-h-screen">
        <div className="p-6 lg:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
