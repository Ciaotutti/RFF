import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link, useLocation } from "wouter";
import { useState, useEffect } from "react";
import { Loader2, MapPin } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function Login() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, role, login } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated && role) {
      if (role === "organiser") setLocation("/organiser/dashboard");
      else if (role === "market_manager") setLocation("/market-manager");
      else if (role === "trader") setLocation("/dashboard");
    }
  }, [isAuthenticated, role, setLocation]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const result = await login(email, password);

      if (!result.success) {
        toast({
          title: "Login Failed",
          description: result.error || "Invalid email or password",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      if (result.redirectTo) {
        setLocation(result.redirectTo);
      } else {
        setLocation("/dashboard");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      });
      setIsLoading(false);
    }
  };

  return (
    <div className="h-[100dvh] flex flex-col lg:h-auto lg:min-h-screen lg:grid lg:grid-cols-2 relative overflow-hidden">
      <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1488459716781-31db52582fe9?q=80&w=2000&auto=format&fit=crop')] bg-cover bg-center"></div>
      <div className="absolute inset-0 bg-[#1a3824]/85 lg:hidden"></div>

      {/* Mobile: single unified column */}
      <div className="flex flex-col h-full relative z-10 px-5 py-6 lg:hidden">
        <div className="flex items-center justify-between mb-5">
          <img
            src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg"
            alt="Real Food Markets"
            className="h-8 brightness-0 invert"
          />
        </div>

        <h1 className="text-2xl font-serif font-medium text-white leading-tight mb-1">
          Join London's Best{" "}
          <span className="text-[#a8cda8] italic">Food & Craft</span> Markets
        </h1>
        <p className="text-xs text-white/60 leading-snug mb-5">
          Connect with vibrant communities at our curated London events.
        </p>

        <div className="bg-white rounded-xl p-4 shadow-lg mb-4">
          <p className="text-sm font-semibold text-zinc-800 mb-3" data-testid="text-login-title">Sign In</p>
          <form onSubmit={handleLogin} className="space-y-2.5">
            <Input
              type="email"
              placeholder="Email address"
              className="h-10 text-sm bg-zinc-50 border-zinc-200 focus-visible:ring-[#1a3824]"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              data-testid="input-email"
            />
            <Input
              type="password"
              placeholder="Password"
              className="h-10 text-sm bg-zinc-50 border-zinc-200 focus-visible:ring-[#1a3824]"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              data-testid="input-password"
            />
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => { setForgotEmail(email); setForgotOpen(true); }}
                className="text-[11px] text-[#1a3824] hover:underline font-medium"
                data-testid="link-forgot-password"
              >
                Forgot password?
              </button>
              <Button
                type="submit"
                className="h-10 px-8 text-sm font-semibold bg-[#1a3824] hover:bg-[#254d32] text-white rounded-lg"
                disabled={isLoading}
                data-testid="button-login"
              >
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Sign In"}
              </Button>
            </div>
          </form>
        </div>

        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/15 mb-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#a8cda8] mb-3">Register your interest</p>
          <div className="space-y-2">
            <Link href="/register">
              <Button
                variant="secondary"
                className="w-full h-12 text-sm font-semibold bg-white text-[#1a3824] hover:bg-[#f0f5f0] rounded-lg shadow-md"
                data-testid="button-register-food"
              >
                Food & Drink →
              </Button>
            </Link>
            <Link href="/register/craft">
              <Button
                variant="secondary"
                className="w-full h-12 text-sm font-semibold bg-white text-[#1a3824] hover:bg-[#f0f5f0] rounded-lg shadow-md"
                data-testid="button-register-craft"
              >
                Craft & Design →
              </Button>
            </Link>
          </div>
          <p className="text-[10px] text-white/50 mt-2">
            Street food, artisan produce, handmade goods, jewellery, ceramics & more.
          </p>
        </div>

        <div className="mt-auto pt-3 border-t border-white/10">
          <p className="text-[10px] text-[#a8cda8]/60 font-medium flex items-center gap-1.5">
            <MapPin className="w-2.5 h-2.5 flex-shrink-0" />
            Euston · Kings Cross · Canopy Market · Greenwich · Elephant Park · Duke of York Square
          </p>
          <p className="text-[10px] text-white/30 mt-1">
            &copy; {new Date().getFullYear()} Real Food Markets
          </p>
        </div>
      </div>

      {/* Desktop: left panel — hero/branding */}
      <div className="hidden lg:flex flex-col text-white relative overflow-hidden p-12">
        <div className="absolute inset-0 bg-[#1a3824]/85"></div>
        <div className="absolute inset-0 bg-gradient-to-br from-[#1a3824]/40 via-transparent to-transparent"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a1a10]/70 via-transparent to-transparent"></div>

        <div className="relative z-10 flex flex-col h-full">
          <div>
            <img
              src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg"
              alt="Real Food Markets"
              className="h-14 brightness-0 invert"
            />
          </div>

          <div className="flex-grow flex flex-col justify-center max-w-lg">
            <h1 className="text-5xl font-serif font-medium leading-tight mb-5">
              Join London's Best <br />
              <span className="text-[#a8cda8] italic">Food & Craft</span> Markets
            </h1>

            <p className="text-base text-[#c8d8c8] font-light leading-relaxed mb-10">
              We connect independent producers and makers with vibrant communities.
              Submit your details to start trading at our curated events.
            </p>

            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#a8cda8] mb-1">Register your interest</p>
              <div className="grid sm:grid-cols-2 gap-3">
                <Link href="/register">
                  <Button
                    variant="secondary"
                    className="w-full h-14 text-base font-semibold bg-white text-[#1a3824] hover:bg-[#f0f5f0] rounded-xl shadow-lg hover:shadow-xl transition-all"
                    data-testid="button-register-food"
                  >
                    Food & Drink
                  </Button>
                </Link>
                <Link href="/register/craft">
                  <Button
                    variant="secondary"
                    className="w-full h-14 text-base font-semibold bg-white/10 text-white border border-white/30 hover:bg-white/20 backdrop-blur-sm rounded-xl transition-all"
                    data-testid="button-register-craft"
                  >
                    Craft & Design
                  </Button>
                </Link>
              </div>
              <p className="text-xs text-white/50 pt-1">
                Street food, artisan produce, handmade goods, jewellery, ceramics & more.
              </p>
            </div>
          </div>

          <div className="pt-8 border-t border-white/10">
            <p className="text-sm text-[#a8cda8]/70 font-medium tracking-wide flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
              Euston · Kings Cross · Canopy Market · Greenwich · Elephant Park · Duke of York Square
            </p>
            <div className="text-xs text-white/40 mt-3">
              &copy; {new Date().getFullYear()} Real Food Markets. All rights reserved.
            </div>
          </div>
        </div>
      </div>

      {/* Desktop: right panel — login form */}
      <div className="hidden lg:flex items-center justify-center p-8 relative overflow-hidden">
        <div className="absolute inset-0" style={{backdropFilter: 'grayscale(1) contrast(1.3) brightness(1.15)'}}></div>
        <div className="absolute inset-0 bg-white/70"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-white/40 via-white/60 to-white/75"></div>

        <div className="relative z-10 w-full max-w-[420px] space-y-8 animate-in fade-in duration-500">
          <div className="text-left space-y-2">
            <h2 className="text-3xl font-serif font-bold text-zinc-900" data-testid="text-login-title-desktop">Sign In</h2>
            <p className="text-zinc-500 font-sans text-sm">Sign in to manage your bookings and profile.</p>
          </div>

          <div className="bg-white/90 backdrop-blur-sm p-8 rounded-2xl shadow-sm border border-zinc-200/80">
            <form onSubmit={handleLogin} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email-desktop" className="text-zinc-700 font-medium">Email Address</Label>
                <Input
                  id="email-desktop"
                  type="email"
                  placeholder="you@example.com"
                  className="h-12 bg-white/80 border-zinc-200 focus-visible:ring-green-600 focus-visible:border-green-600 transition-colors"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  data-testid="input-email-desktop"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password-desktop" className="text-zinc-700 font-medium">Password</Label>
                  <button
                    type="button"
                    onClick={() => { setForgotEmail(email); setForgotOpen(true); }}
                    className="text-xs text-green-700 hover:text-green-800 hover:underline font-medium"
                    data-testid="link-forgot-password-desktop"
                  >
                    Forgot password?
                  </button>
                </div>
                <Input
                  id="password-desktop"
                  type="password"
                  className="h-12 bg-white/80 border-zinc-200 focus-visible:ring-green-600 focus-visible:border-green-600 transition-colors"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  data-testid="input-password-desktop"
                />
              </div>

              <Button
                type="submit"
                className="w-full h-12 text-base font-semibold bg-[#1a3824] hover:bg-[#254d32] text-white shadow-md hover:shadow-lg transition-all"
                disabled={isLoading}
                data-testid="button-login-desktop"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : "Sign In"}
              </Button>
            </form>
          </div>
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
            onSubmit={async (e) => {
              e.preventDefault();
              setForgotLoading(true);
              try {
                const res = await fetch("/api/auth/forgot-password", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ email: forgotEmail }),
                });
                if (!res.ok) {
                  const data = await res.json();
                  toast({ title: "Error", description: data.error || "Something went wrong.", variant: "destructive" });
                } else {
                  toast({ title: "Check Your Email", description: "If an account with that email exists, a password reset link has been sent." });
                  setForgotOpen(false);
                }
              } catch {
                toast({ title: "Error", description: "Something went wrong. Please try again.", variant: "destructive" });
              } finally {
                setForgotLoading(false);
              }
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
