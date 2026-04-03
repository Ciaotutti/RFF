import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link, useLocation, useSearch } from "wouter";
import { useState, useEffect, useRef } from "react";
import { Loader2, MapPin, ArrowLeft } from "lucide-react";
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
  const searchString = useSearch();
  const { isAuthenticated, role, login } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const emailInputRef = useRef<HTMLInputElement>(null);

  const showSignIn = new URLSearchParams(searchString).get("view") === "signin";

  useEffect(() => {
    if (isAuthenticated && role) {
      if (role === "organiser") setLocation("/organiser/dashboard");
      else if (role === "market_manager") setLocation("/market-manager");
      else if (role === "trader") setLocation("/dashboard");
    }
  }, [isAuthenticated, role, setLocation]);

  useEffect(() => {
    if (showSignIn && emailInputRef.current) {
      emailInputRef.current.focus();
    }
  }, [showSignIn]);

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

  if (showSignIn) {
    return (
      <div className="min-h-screen relative overflow-y-auto flex flex-col">
        <div className="fixed inset-0 bg-[url('https://images.unsplash.com/photo-1488459716781-31db52582fe9?q=80&w=2000&auto=format&fit=crop')] bg-cover bg-center"></div>
        <div className="fixed inset-0 bg-[#1a3824]/85"></div>
        <div className="fixed inset-0 bg-gradient-to-br from-[#1a3824]/40 via-transparent to-transparent"></div>
        <div className="fixed inset-0 bg-gradient-to-t from-[#0a1a10]/70 via-transparent to-transparent"></div>

        <div className="relative z-10 flex flex-col min-h-screen p-8 lg:p-12">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setLocation("/")}
              className="text-white/70 hover:text-white transition-colors"
              aria-label="Back to landing page"
              data-testid="button-back-to-landing"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <img 
              src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg" 
              alt="Real Food Markets" 
              className="h-10 lg:h-12 brightness-0 invert" 
            />
          </div>

          <div className="flex-grow flex items-center justify-center py-8">
            <div className="w-full max-w-[420px] animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="bg-white/90 backdrop-blur-xl rounded-3xl shadow-2xl overflow-hidden">
                <div className="bg-[#1a3824] px-8 pt-8 pb-6">
                  <h1 className="text-2xl font-serif font-bold text-white" data-testid="text-login-title">Welcome back</h1>
                  <p className="text-[#a8cda8] text-sm mt-1">Sign in to manage your bookings and profile.</p>
                </div>

                <div className="px-8 py-8">
                  <form onSubmit={handleLogin} className="space-y-5">
                    <div className="space-y-2">
                      <Label htmlFor="email" className="text-zinc-700 font-medium text-sm">Email Address</Label>
                      <Input 
                        ref={emailInputRef}
                        id="email" 
                        type="email" 
                        placeholder="you@example.com"
                        className="h-12 bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400 focus-visible:ring-[#1a3824] focus-visible:border-[#1a3824] transition-colors rounded-xl"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        data-testid="input-email"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="password" className="text-zinc-700 font-medium text-sm">Password</Label>
                        <button
                          type="button"
                          onClick={() => { setForgotEmail(email); setForgotOpen(true); }}
                          className="text-xs text-[#1a3824] hover:text-[#254d32] hover:underline font-medium"
                          data-testid="link-forgot-password"
                        >
                          Forgot password?
                        </button>
                      </div>
                      <Input 
                        id="password" 
                        type="password" 
                        className="h-12 bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400 focus-visible:ring-[#1a3824] focus-visible:border-[#1a3824] transition-colors rounded-xl"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        data-testid="input-password"
                      />
                    </div>

                    <Button 
                      type="submit" 
                      className="w-full h-12 text-base font-semibold bg-[#1a3824] hover:bg-[#254d32] text-white shadow-md hover:shadow-lg transition-all rounded-xl" 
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

                <div className="px-8 pb-6 text-center">
                  <p className="text-xs text-zinc-400">
                    New trader? <Link href="/register" className="text-[#1a3824] hover:underline font-semibold">Register your interest</Link>
                  </p>
                </div>
              </div>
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

  return (
    <div className="min-h-screen relative overflow-y-auto">
      <div className="fixed inset-0 bg-[url('https://images.unsplash.com/photo-1488459716781-31db52582fe9?q=80&w=2000&auto=format&fit=crop')] bg-cover bg-center"></div>
      <div className="fixed inset-0 bg-[#1a3824]/85"></div>
      <div className="fixed inset-0 bg-gradient-to-br from-[#1a3824]/40 via-transparent to-transparent"></div>
      <div className="fixed inset-0 bg-gradient-to-t from-[#0a1a10]/70 via-transparent to-transparent"></div>
      
      <div className="relative z-10 flex flex-col min-h-screen p-8 lg:p-12 text-white">
        <div>
          <img 
            src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg" 
            alt="Real Food Markets" 
            className="h-12 lg:h-14 brightness-0 invert" 
          />
        </div>

        <div className="flex-grow flex flex-col justify-center max-w-lg">
          <h1 className="text-4xl lg:text-5xl font-serif font-medium leading-tight mb-5">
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

          <div className="mt-8">
            <Button
              variant="secondary"
              onClick={() => setLocation("/?view=signin")}
              className="w-full sm:w-auto h-12 px-8 text-base font-semibold bg-transparent text-white border border-white/40 hover:bg-white/10 backdrop-blur-sm rounded-xl transition-all"
              data-testid="button-go-to-signin"
            >
              Sign In
            </Button>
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
  );
}
