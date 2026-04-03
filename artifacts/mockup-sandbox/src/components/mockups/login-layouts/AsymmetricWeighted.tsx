import React, { useState } from "react";
import { Loader2, MapPin } from "lucide-react";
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

const locations = [
  "Euston",
  "Kings Cross",
  "Canopy Market",
  "Greenwich",
  "Elephant Park",
  "Duke of York Square",
];

function mockRedirectByRole(role: string) {
  if (role === "organiser") return "/organiser/dashboard";
  if (role === "market_manager") return "/market-manager";
  return "/dashboard";
}

export default function AsymmetricWeighted() {
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
    <div className="min-h-screen relative overflow-hidden">
      <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1488459716781-31db52582fe9?q=80&w=2000&auto=format&fit=crop')] bg-cover bg-center"></div>
      <div className="absolute inset-0 bg-[#1a3824]/75"></div>
      <div className="absolute inset-0 bg-gradient-to-r from-[#0f2618]/60 to-transparent"></div>

      <div className="relative z-10 min-h-screen flex flex-col lg:flex-row">
        <div className="lg:w-[70%] flex flex-col p-6 lg:p-10">
          <div className="bg-white rounded-2xl shadow-2xl shadow-black/20 p-6 max-w-[380px] w-full">
            <div className="flex items-center gap-3 mb-5">
              <img
                src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg"
                alt="Real Food Markets"
                className="h-7"
              />
              <div className="h-5 w-px bg-zinc-200"></div>
              <span className="text-xs text-zinc-400 font-medium uppercase tracking-wider">
                Trader Portal
              </span>
            </div>

            <h2 className="text-lg font-serif font-bold text-zinc-900 mb-1" data-testid="text-login-title">
              Sign in
            </h2>
            <p className="text-xs text-zinc-500 mb-4">
              Manage your bookings and profile.
            </p>

            <form onSubmit={handleLogin} className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="email" className="text-xs text-zinc-600">
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  className="h-10 text-sm bg-zinc-50 border-zinc-200 focus-visible:ring-[#1a3824] rounded-lg"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  data-testid="input-email"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-xs text-zinc-600">
                    Password
                  </Label>
                  <button
                    type="button"
                    onClick={() => { setForgotEmail(email); setForgotOpen(true); }}
                    className="text-[11px] text-[#1a3824] hover:underline font-medium"
                    data-testid="link-forgot-password"
                  >
                    Forgot password?
                  </button>
                </div>
                <Input
                  id="password"
                  type="password"
                  className="h-10 text-sm bg-zinc-50 border-zinc-200 focus-visible:ring-[#1a3824] rounded-lg"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  data-testid="input-password"
                />
              </div>

              <Button
                type="submit"
                className="w-full h-10 text-sm font-semibold bg-[#1a3824] hover:bg-[#254d32] text-white rounded-lg"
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

          <div className="mt-auto pt-8 hidden lg:block">
            <p className="text-[10px] text-white/30">
              &copy; {new Date().getFullYear()} Real Food Markets. All rights reserved.
            </p>
          </div>
        </div>

        <div className="lg:w-[30%] flex flex-col p-6 lg:p-8 lg:pt-10 lg:border-l lg:border-white/10 bg-black/20 lg:bg-transparent backdrop-blur-sm lg:backdrop-blur-none">
          <div className="lg:sticky lg:top-10 space-y-6">
            <div>
              <h1 className="text-2xl lg:text-3xl font-serif font-medium text-white leading-tight">
                Join London's Best{" "}
                <span className="text-[#a8cda8] italic">Food & Craft</span> Markets
              </h1>
              <p className="text-sm text-white/60 mt-3 leading-relaxed">
                We connect independent producers and makers with vibrant communities.
                Submit your details to start trading at our curated events.
              </p>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#a8cda8]">
                Register your interest
              </p>
              <Button
                variant="secondary"
                className="w-full h-11 text-sm font-semibold bg-white text-[#1a3824] hover:bg-[#f0f5f0] rounded-xl shadow-lg"
                onClick={() => window.location.href = '/register'}
                data-testid="button-register-food"
              >
                Food & Drink
              </Button>
              <Button
                variant="secondary"
                className="w-full h-11 text-sm font-semibold bg-white/10 text-white border border-white/25 hover:bg-white/20 backdrop-blur-sm rounded-xl"
                onClick={() => window.location.href = '/register/craft'}
                data-testid="button-register-craft"
              >
                Craft & Design
              </Button>
            </div>

            <div className="pt-4 border-t border-white/10">
              <div className="space-y-1.5">
                {locations.map((loc) => (
                  <div
                    key={loc}
                    className="flex items-center gap-2 text-white/40"
                    data-testid={`text-location-${loc.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <MapPin className="w-3 h-3 flex-shrink-0" />
                    <span className="text-xs">{loc}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <p className="text-[10px] text-white/20 mt-6 lg:hidden">
            &copy; {new Date().getFullYear()} Real Food Markets. All rights reserved.
          </p>
        </div>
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
