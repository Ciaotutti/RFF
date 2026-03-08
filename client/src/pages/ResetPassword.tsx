import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLocation } from "wouter";
import { useState, useEffect } from "react";
import { Loader2, CheckCircle2, XCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function ResetPassword({ token }: { token: string }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isValidating, setIsValidating] = useState(true);
  const [tokenStatus, setTokenStatus] = useState<"valid" | "invalid" | "used" | "expired" | "error">("valid");
  const [isComplete, setIsComplete] = useState(false);

  useEffect(() => {
    async function validateToken() {
      try {
        const res = await fetch(`/api/auth/reset-password/${token}`);
        const data = await res.json();
        if (data.valid) {
          setTokenStatus("valid");
        } else {
          setTokenStatus(data.reason || "invalid");
        }
      } catch {
        setTokenStatus("error");
      } finally {
        setIsValidating(false);
      }
    }
    validateToken();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      toast({
        title: "Passwords don't match",
        description: "Please make sure both passwords are the same.",
        variant: "destructive",
      });
      return;
    }

    if (password.length < 8) {
      toast({
        title: "Password too short",
        description: "Password must be at least 8 characters.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        toast({
          title: "Error",
          description: data.error || "Something went wrong.",
          variant: "destructive",
        });
        return;
      }

      setIsComplete(true);
    } catch {
      toast({
        title: "Error",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isValidating) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-8">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Validating your reset link...</p>
        </div>
      </div>
    );
  }

  if (tokenStatus !== "valid") {
    const messages: Record<string, { title: string; description: string }> = {
      invalid: { title: "Invalid Link", description: "This password reset link is not valid. Please request a new one from the login page." },
      used: { title: "Link Already Used", description: "This password reset link has already been used. If you need to reset your password again, please request a new link from the login page." },
      expired: { title: "Link Expired", description: "This password reset link has expired. Please request a new one from the login page." },
      error: { title: "Something Went Wrong", description: "We couldn't validate your reset link. Please try again or request a new one." },
    };
    const msg = messages[tokenStatus] || messages.error;

    return (
      <div className="min-h-screen grid lg:grid-cols-2">
        <div className="hidden lg:flex flex-col justify-between bg-primary p-12 text-primary-foreground relative overflow-hidden">
          <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1488459716781-31db52582fe9?q=80&w=800&auto=format&fit=crop')] bg-cover bg-center opacity-20 mix-blend-overlay"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-primary via-transparent to-transparent"></div>
          <div className="relative z-10">
            <img
              src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg"
              alt="Real Food Festival"
              className="h-16 mb-8 brightness-0 invert"
            />
            <h1 className="text-4xl font-serif font-bold mb-4">Supporting Independent<br/>Food Producers</h1>
            <p className="text-lg opacity-90 max-w-md">Join our community of artisan traders and bring real food to the heart of London.</p>
          </div>
          <div className="relative z-10 text-sm opacity-70">
            &copy; {new Date().getFullYear()} Real Food Festival. All rights reserved.
          </div>
        </div>
        <div className="flex items-center justify-center p-8 bg-background">
          <div className="w-full max-w-md space-y-6 text-center animate-in fade-in duration-300">
            <XCircle className="h-16 w-16 text-destructive mx-auto" />
            <h2 className="text-2xl font-serif font-bold text-foreground">{msg.title}</h2>
            <p className="text-muted-foreground">{msg.description}</p>
            <Button onClick={() => setLocation("/login")} className="w-full h-11" data-testid="button-back-to-login">
              Back to Login
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (isComplete) {
    return (
      <div className="min-h-screen grid lg:grid-cols-2">
        <div className="hidden lg:flex flex-col justify-between bg-primary p-12 text-primary-foreground relative overflow-hidden">
          <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1488459716781-31db52582fe9?q=80&w=800&auto=format&fit=crop')] bg-cover bg-center opacity-20 mix-blend-overlay"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-primary via-transparent to-transparent"></div>
          <div className="relative z-10">
            <img
              src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg"
              alt="Real Food Festival"
              className="h-16 mb-8 brightness-0 invert"
            />
            <h1 className="text-4xl font-serif font-bold mb-4">Supporting Independent<br/>Food Producers</h1>
            <p className="text-lg opacity-90 max-w-md">Join our community of artisan traders and bring real food to the heart of London.</p>
          </div>
          <div className="relative z-10 text-sm opacity-70">
            &copy; {new Date().getFullYear()} Real Food Festival. All rights reserved.
          </div>
        </div>
        <div className="flex items-center justify-center p-8 bg-background">
          <div className="w-full max-w-md space-y-6 text-center animate-in fade-in duration-300">
            <CheckCircle2 className="h-16 w-16 text-primary mx-auto" />
            <h2 className="text-2xl font-serif font-bold text-foreground">Password Reset Complete</h2>
            <p className="text-muted-foreground">Your password has been updated successfully. You can now sign in with your new password.</p>
            <Button onClick={() => setLocation("/login")} className="w-full h-11" data-testid="button-sign-in">
              Sign In
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between bg-primary p-12 text-primary-foreground relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1488459716781-31db52582fe9?q=80&w=800&auto=format&fit=crop')] bg-cover bg-center opacity-20 mix-blend-overlay"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-primary via-transparent to-transparent"></div>
        <div className="relative z-10">
          <img
            src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg"
            alt="Real Food Festival"
            className="h-16 mb-8 brightness-0 invert"
          />
          <h1 className="text-4xl font-serif font-bold mb-4">Supporting Independent<br/>Food Producers</h1>
          <p className="text-lg opacity-90 max-w-md">Join our community of artisan traders and bring real food to the heart of London.</p>
        </div>
        <div className="relative z-10 text-sm opacity-70">
          &copy; {new Date().getFullYear()} Real Food Festival. All rights reserved.
        </div>
      </div>

      <div className="flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md space-y-8 animate-in fade-in duration-300">
          <div className="text-center lg:text-left">
            <img
              src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg"
              alt="Real Food Festival"
              className="h-12 mb-6 mx-auto lg:mx-0 lg:hidden"
            />
            <h2 className="text-3xl font-serif font-bold text-foreground">Set New Password</h2>
            <p className="text-muted-foreground mt-2">Enter your new password below.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="password">New Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="At least 8 characters"
                className="h-11"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                data-testid="input-new-password"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm New Password</Label>
              <Input
                id="confirm-password"
                type="password"
                placeholder="Re-enter your password"
                className="h-11"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={8}
                data-testid="input-confirm-password"
              />
            </div>

            <Button
              type="submit"
              className="w-full h-11 text-base shadow-md hover:shadow-lg transition-all"
              disabled={isLoading}
              data-testid="button-reset-password"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Resetting...
                </>
              ) : "Reset Password"}
            </Button>
          </form>

          <div className="text-center">
            <button
              type="button"
              onClick={() => setLocation("/login")}
              className="text-sm text-primary hover:underline font-medium"
              data-testid="link-back-to-login"
            >
              Back to Login
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
