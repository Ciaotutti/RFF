import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link, useLocation } from "wouter";
import { useState, useEffect, useRef } from "react";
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
  const emailInputRef = useRef<HTMLInputElement>(null);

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
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left Panel - Marketing / Green Overlay */}
      <div className="relative lg:w-1/2 flex flex-col p-8 lg:p-12 text-white min-h-[60vh] lg:min-h-screen">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1488459716781-31db52582fe9?q=80&w=2000&auto=format&fit=crop')] bg-cover bg-center lg:bg-[size:200%_auto] lg:bg-[position:left_center]"></div>
        <div className="absolute inset-0 bg-[#1a3824]/85"></div>
        <div className="absolute inset-0 bg-gradient-to-br from-[#1a3824]/40 via-transparent to-transparent"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a1a10]/70 via-transparent to-transparent"></div>

        <div className="relative z-10 flex flex-col flex-grow">
          <div>
            <img
              src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg"
              alt="Real Food Markets"
              className="h-12 lg:h-14 brightness-0 invert"
            />
          </div>

          <div className="flex-grow flex flex-col justify-center max-w-lg py-8">
            <h1 className="text-3xl lg:text-4xl xl:text-5xl font-serif font-medium leading-tight mb-5">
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
              <MapPin className="w-3.5 h-3.5" />
              Euston · Kings Cross · Canopy Market · Greenwich · Elephant Park · Duke of York Square
            </p>
            <div className="text-xs text-white/40 mt-3">
              &copy; {new Date().getFullYear()} Real Food Markets. All rights reserved.
            </div>
          </div>
        </div>
      </div>

      {/* SVG filter for sketch/edge-detection effect */}
      <svg className="absolute w-0 h-0" aria-hidden="true">
        <defs>
          <filter id="sketch-filter">
            <feGaussianBlur in="SourceGraphic" stdDeviation="0.7" result="blur" />
            <feColorMatrix type="saturate" values="0" in="SourceGraphic" result="gray" />
            <feColorMatrix type="saturate" values="0" in="blur" result="grayBlur" />
            <feComposite in="gray" in2="grayBlur" operator="arithmetic" k1="0" k2="1.5" k3="-1.2" k4="0" result="edges" />
            <feComponentTransfer in="edges" result="boosted">
              <feFuncR type="linear" slope="6" intercept="-0.5" />
              <feFuncG type="linear" slope="6" intercept="-0.5" />
              <feFuncB type="linear" slope="6" intercept="-0.5" />
            </feComponentTransfer>
            <feColorMatrix type="matrix" in="boosted" result="inverted"
              values="-1 0 0 0 1
                       0 -1 0 0 1
                       0 0 -1 0 1
                       0 0 0 1 0" />
          </filter>
        </defs>
      </svg>

      {/* Right Panel - Sign In Form */}
      <div className="relative lg:w-1/2 flex items-center justify-center p-8 lg:p-12 min-h-[40vh] lg:min-h-screen bg-[#f8f7f5]">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1488459716781-31db52582fe9?q=80&w=2000&auto=format&fit=crop')] bg-cover bg-center lg:bg-[size:200%_auto] lg:bg-[position:right_center] opacity-[0.12]" style={{ filter: 'url(#sketch-filter)' }}></div>
        <div className="absolute inset-0 bg-[#f8f7f5]/80"></div>

        <div className="relative z-10 w-full max-w-[420px]">
          <div className="space-y-2 mb-6">
            <h1 className="text-3xl font-serif font-bold text-[#1a3824]" data-testid="text-login-title">Welcome back</h1>
            <p className="text-[#5a6e5a] text-sm">Sign in to manage your bookings and profile.</p>
          </div>

          <div className="bg-white rounded-2xl border border-[#e2e8e2] shadow-sm p-8">
            <form onSubmit={handleLogin} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-[#1a3824]/80 font-medium text-sm">Email Address</Label>
                <Input
                  ref={emailInputRef}
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  className="h-12 bg-[#f8f7f5] border-[#d4ddd4] text-[#1a3824] placeholder:text-[#1a3824]/30 focus-visible:ring-[#1a3824]/30 focus-visible:border-[#1a3824]/40 transition-colors rounded-xl"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  data-testid="input-email"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-[#1a3824]/80 font-medium text-sm">Password</Label>
                  <button
                    type="button"
                    onClick={() => { setForgotEmail(email); setForgotOpen(true); }}
                    className="text-xs text-[#1a3824]/60 hover:text-[#1a3824] hover:underline font-medium"
                    data-testid="link-forgot-password"
                  >
                    Forgot password?
                  </button>
                </div>
                <Input
                  id="password"
                  type="password"
                  className="h-12 bg-[#f8f7f5] border-[#d4ddd4] text-[#1a3824] placeholder:text-[#1a3824]/30 focus-visible:ring-[#1a3824]/30 focus-visible:border-[#1a3824]/40 transition-colors rounded-xl"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  data-testid="input-password"
                />
              </div>

              <Button
                type="submit"
                className="w-full h-12 text-base font-semibold bg-[#1a3824] text-white hover:bg-[#254d32] shadow-md hover:shadow-lg transition-all rounded-xl"
                disabled={isLoading}
                data-testid="button-login"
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

          <div className="text-center mt-6">
            <p className="text-xs text-[#1a3824]/40">
              New trader? <Link href="/register" className="text-[#1a3824] hover:underline font-semibold">Register your interest</Link>
            </p>
          </div>
        </div>
      </div>

      {/* Forgot Password Dialog */}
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
