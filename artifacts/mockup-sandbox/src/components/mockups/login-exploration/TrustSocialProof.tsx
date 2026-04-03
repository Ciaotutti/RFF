import React, { useState } from "react";
import { Loader2, Star, Users, MapPin, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const testimonials = [
  {
    quote: "Real Food Markets gave us the platform to grow from a weekend hobby into a full-time business.",
    name: "Sarah Chen",
    role: "Dim Sum Kitchen",
    rating: 5,
  },
  {
    quote: "The footfall is incredible. Our best markets by far — professional, well-organised, great community.",
    name: "Marcus Williams",
    role: "Smoky Brothers BBQ",
    rating: 5,
  },
];

const stats = [
  { icon: Users, value: "200+", label: "Active traders" },
  { icon: MapPin, value: "6", label: "London locations" },
  { icon: Calendar, value: "10+", label: "Years running" },
];

function mockRedirectByRole(role: string) {
  if (role === "organiser") return "/organiser/dashboard";
  if (role === "market_manager") return "/market-manager";
  return "/dashboard";
}

export default function TrustSocialProof() {
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showLogin, setShowLogin] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      const redirectTo = mockRedirectByRole("trader");
      console.log("Would redirect to:", redirectTo);
      setIsLoading(false);
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-[#fafaf8] flex flex-col">
      <div className="bg-[#1a3824] px-5 pt-6 pb-5">
        <div className="flex items-center justify-between mb-6">
          <img
            src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg"
            alt="Real Food Markets"
            className="h-7 brightness-0 invert"
          />
          <button
            onClick={() => setShowLogin(!showLogin)}
            className="text-xs text-white/70 hover:text-white font-medium underline underline-offset-2"
            data-testid="button-toggle-login"
          >
            {showLogin ? "Hide" : "Sign In"}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-6">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="text-center py-3 px-2 rounded-xl bg-white/8 border border-white/10"
              data-testid={`stat-${stat.label.toLowerCase().replace(/\s+/g, '-')}`}
            >
              <stat.icon className="w-4 h-4 text-[#a8cda8] mx-auto mb-1.5" />
              <p className="text-xl font-bold text-white leading-none">{stat.value}</p>
              <p className="text-[10px] text-white/50 mt-1 leading-tight">{stat.label}</p>
            </div>
          ))}
        </div>

        <h1 className="text-xl font-serif font-medium text-white leading-snug" data-testid="text-login-title">
          Join London's most trusted{" "}
          <span className="text-[#a8cda8] italic">food & craft</span> market network
        </h1>
      </div>

      {showLogin && (
        <div className="bg-white border-b border-zinc-200 px-5 py-5 animate-in slide-in-from-top-2 duration-300">
          <form onSubmit={handleLogin} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs text-zinc-500">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                className="h-10 text-sm bg-zinc-50 border-zinc-200 focus-visible:ring-[#1a3824]"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                data-testid="input-email"
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <Label htmlFor="password" className="text-xs text-zinc-500">Password</Label>
                <button
                  type="button"
                  onClick={() => { setForgotEmail(email); setForgotOpen(true); }}
                  className="text-[11px] text-[#1a3824] hover:underline"
                  data-testid="link-forgot-password"
                >
                  Forgot password?
                </button>
              </div>
              <Input
                id="password"
                type="password"
                className="h-10 text-sm bg-zinc-50 border-zinc-200 focus-visible:ring-[#1a3824]"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                data-testid="input-password"
              />
            </div>
            <Button
              type="submit"
              className="w-full h-10 text-sm bg-[#1a3824] hover:bg-[#254d32] text-white"
              disabled={isLoading}
              data-testid="button-login"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                "Sign In"
              )}
            </Button>
          </form>
        </div>
      )}

      <div className="flex-1 px-5 py-6 flex flex-col">
        <div className="space-y-4 mb-8">
          {testimonials.map((t, i) => (
            <div
              key={i}
              className="bg-white rounded-xl p-4 border border-zinc-100 shadow-sm"
              data-testid={`card-testimonial-${i}`}
            >
              <div className="flex gap-0.5 mb-2">
                {Array.from({ length: t.rating }).map((_, j) => (
                  <Star
                    key={j}
                    className="w-3 h-3 fill-amber-400 text-amber-400"
                  />
                ))}
              </div>
              <p className="text-sm text-zinc-700 leading-relaxed italic">
                "{t.quote}"
              </p>
              <div className="mt-3 flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-[#1a3824]/10 flex items-center justify-center">
                  <span className="text-xs font-bold text-[#1a3824]">
                    {t.name[0]}
                  </span>
                </div>
                <div>
                  <p className="text-xs font-semibold text-zinc-800">{t.name}</p>
                  <p className="text-[11px] text-zinc-400">{t.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-auto space-y-3">
          <p className="text-sm font-semibold text-zinc-800">Start trading with us</p>
          <Button
            className="w-full h-12 text-base font-semibold bg-[#1a3824] hover:bg-[#254d32] text-white rounded-xl shadow-lg"
            onClick={() => window.location.href = '/register'}
            data-testid="button-register-food"
          >
            Register — Food & Drink
          </Button>
          <Button
            variant="outline"
            className="w-full h-11 text-sm font-medium border-[#1a3824]/20 text-[#1a3824] hover:bg-[#1a3824]/5 rounded-xl"
            onClick={() => window.location.href = '/register/craft'}
            data-testid="button-register-craft"
          >
            Register — Craft & Design
          </Button>
          <p className="text-[10px] text-zinc-300 text-center pt-2">
            Euston · Kings Cross · Canopy Market · Greenwich · Elephant Park · Duke of York Square
          </p>
        </div>

        <p className="text-[10px] text-zinc-300 mt-6 text-center">
          &copy; {new Date().getFullYear()} Real Food Markets
        </p>
      </div>

      <Dialog open={forgotOpen} onOpenChange={setForgotOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reset Your Password</DialogTitle>
            <DialogDescription>
              Enter your email address and we'll send you a link to reset your password.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setForgotLoading(true);
              setTimeout(() => {
                setForgotLoading(false);
                setForgotOpen(false);
              }, 1000);
            }}
          >
            <div className="space-y-2 py-2">
              <Label htmlFor="forgot-email">Email Address</Label>
              <Input
                id="forgot-email"
                type="email"
                placeholder="you@example.com"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                required
                data-testid="input-forgot-email"
              />
            </div>
            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setForgotOpen(false)} data-testid="button-forgot-cancel">
                Cancel
              </Button>
              <Button type="submit" disabled={forgotLoading} className="bg-[#1a3824] hover:bg-[#254d32]" data-testid="button-forgot-submit">
                {forgotLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : "Send Reset Link"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
