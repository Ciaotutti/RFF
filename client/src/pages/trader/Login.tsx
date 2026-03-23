import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link, useLocation } from "wouter";
import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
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
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="flex flex-col justify-between bg-primary p-8 lg:p-12 text-primary-foreground relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1488459716781-31db52582fe9?q=80&w=800&auto=format&fit=crop')] bg-cover bg-center opacity-20 mix-blend-overlay"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-primary via-transparent to-transparent"></div>
        
        <div className="relative z-10">
          <img 
            src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg" 
            alt="Real Food Markets" 
            className="h-14 lg:h-16 mb-6 lg:mb-8 brightness-0 invert" 
          />
          <h1 className="text-3xl lg:text-4xl font-serif font-bold mb-4">Join London's Best<br/>Food & Craft Markets</h1>
          <p className="text-base lg:text-lg opacity-90 max-w-md mb-3">We connect independent food producers, artisan makers, and craft traders with vibrant market communities across London.</p>
          <p className="text-sm lg:text-base opacity-75 max-w-md">Whether you're serving street food, selling handmade goods, or offering artisan produce — we'd love to hear from you.</p>
        </div>

        <div className="relative z-10 mt-8 lg:mt-0 space-y-4">
          <p className="text-sm font-medium uppercase tracking-wide opacity-80">Interested in trading with us?</p>
          <div className="grid grid-cols-2 gap-3 max-w-md">
            <Link href="/register">
              <Button
                variant="secondary"
                className="w-full h-12 text-base font-semibold shadow-md hover:shadow-lg transition-all"
                data-testid="button-register-food"
              >
                Register — Food
              </Button>
            </Link>
            <Link href="/register/craft">
              <Button
                variant="secondary"
                className="w-full h-12 text-base font-semibold shadow-md hover:shadow-lg transition-all"
                data-testid="button-register-craft"
              >
                Register — Craft
              </Button>
            </Link>
          </div>
          <p className="text-xs opacity-60 max-w-md">Submit your details and our team will review your application. We welcome traders of all experience levels.</p>
        </div>

        <div className="relative z-10 text-sm opacity-70 mt-8 lg:mt-0">
          &copy; {new Date().getFullYear()} Real Food Markets. All rights reserved.
        </div>
      </div>

      <div className="flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md space-y-8 animate-in fade-in duration-300">
          <div className="text-center lg:text-left">
            <h2 className="text-3xl font-serif font-bold text-foreground">Trader Login</h2>
            <p className="text-muted-foreground mt-2">Already have an account? Sign in below.</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input 
                id="email" 
                type="email" 
                placeholder="you@example.com"
                className="h-11"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                data-testid="input-email"
              />
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <button
                  type="button"
                  onClick={() => { setForgotEmail(email); setForgotOpen(true); }}
                  className="text-sm text-primary hover:underline font-medium py-2 px-1 -my-2 -mx-1"
                  data-testid="link-forgot-password"
                >
                  Forgot password?
                </button>
              </div>
              <Input 
                id="password" 
                type="password" 
                className="h-11"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                data-testid="input-password"
              />
            </div>

            <Button 
              type="submit" 
              className="w-full h-11 text-base shadow-md hover:shadow-lg transition-all" 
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

          <div className="text-center text-sm text-muted-foreground lg:hidden">
            <p>New trader? <Link href="/register" className="text-primary hover:underline font-medium">Register your interest</Link></p>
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
              <Button type="submit" disabled={forgotLoading} data-testid="button-forgot-submit">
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
