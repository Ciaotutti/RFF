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
    <div className="min-h-screen grid lg:grid-cols-2 relative overflow-hidden">
      <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1488459716781-31db52582fe9?q=80&w=2000&auto=format&fit=crop')] bg-cover bg-center"></div>

      <div className="flex flex-col text-white relative overflow-hidden p-8 lg:p-12">
        <div className="absolute inset-0 bg-[#1a3824]/85"></div>
        <div className="absolute inset-0 bg-gradient-to-br from-[#1a3824]/40 via-transparent to-transparent"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a1a10]/70 via-transparent to-transparent"></div>
        
        <div className="relative z-10 flex flex-col h-full">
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

      <div className="flex items-center justify-center p-8 relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1488459716781-31db52582fe9?q=80&w=2000&auto=format&fit=crop')] bg-cover bg-center" style={{filter: 'grayscale(1) contrast(1.4) brightness(1.2)'}}></div>
        <div className="absolute inset-0 bg-zinc-50/75"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-zinc-50/50 via-zinc-50/70 to-zinc-50/80"></div>
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#1a3824] via-[#2d7a4a] to-[#a8cda8] lg:hidden"></div>

        <div className="relative z-10 w-full max-w-[420px] space-y-8 animate-in fade-in duration-500">
          <div className="text-center lg:text-left space-y-2">
            <h2 className="text-3xl font-serif font-bold text-zinc-900" data-testid="text-login-title">Welcome back</h2>
            <p className="text-zinc-500 font-sans text-sm">Sign in to manage your bookings and profile.</p>
          </div>

          <div className="bg-white/90 backdrop-blur-sm p-8 rounded-2xl shadow-sm border border-zinc-200/80">
            <form onSubmit={handleLogin} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-zinc-700 font-medium">Email Address</Label>
                <Input 
                  id="email" 
                  type="email" 
                  placeholder="you@example.com"
                  className="h-12 bg-white/80 border-zinc-200 focus-visible:ring-green-600 focus-visible:border-green-600 transition-colors"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  data-testid="input-email"
                />
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-zinc-700 font-medium">Password</Label>
                  <button
                    type="button"
                    onClick={() => { setForgotEmail(email); setForgotOpen(true); }}
                    className="text-xs text-green-700 hover:text-green-800 hover:underline font-medium"
                    data-testid="link-forgot-password"
                  >
                    Forgot password?
                  </button>
                </div>
                <Input 
                  id="password" 
                  type="password" 
                  className="h-12 bg-white/80 border-zinc-200 focus-visible:ring-green-600 focus-visible:border-green-600 transition-colors"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  data-testid="input-password"
                />
              </div>

              <Button 
                type="submit" 
                className="w-full h-12 text-base font-semibold bg-[#1a3824] hover:bg-[#254d32] text-white shadow-md hover:shadow-lg transition-all" 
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

          <div className="text-center text-sm text-zinc-500 lg:hidden pt-2">
            <p>New trader? <Link href="/register" className="text-green-700 hover:underline font-semibold">Register your interest</Link></p>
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
