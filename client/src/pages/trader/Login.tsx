import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link, useLocation } from "wouter";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useEffect } from "react";

export default function Login() {
  const [, setLocation] = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [role, setRole] = useState("trader");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      setLocation("/organiser/dashboard");
    }
  }, [isAuthenticated, setLocation]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast({
          title: "Login Failed",
          description: data.error || "Invalid email or password",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      if (role === "organiser") {
        setLocation("/organiser/dashboard");
      } else if (role === "manager") {
        setLocation("/market-manager");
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
      <div className="hidden lg:flex flex-col justify-between bg-primary p-12 text-primary-foreground relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1488459716781-31db52582fe9?q=80&w=2070&auto=format&fit=crop')] bg-cover bg-center opacity-20 mix-blend-overlay"></div>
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
        <div className="w-full max-w-md space-y-8 animate-in slide-in-from-right-10 duration-500">
          <div className="text-center lg:text-left">
            <img 
              src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg" 
              alt="Real Food Festival" 
              className="h-12 mb-6 mx-auto lg:mx-0 lg:hidden" 
            />
            <h2 className="text-3xl font-serif font-bold text-foreground">Welcome Back</h2>
            <p className="text-muted-foreground mt-2">Sign in to your account.</p>
          </div>

          <Tabs defaultValue="trader" onValueChange={setRole} className="w-full">
            <TabsList className="grid w-full grid-cols-3 mb-6">
              <TabsTrigger value="trader" data-testid="tab-trader">Trader</TabsTrigger>
              <TabsTrigger value="organiser" data-testid="tab-organiser">Organiser</TabsTrigger>
              <TabsTrigger value="manager" data-testid="tab-manager">Market Manager</TabsTrigger>
            </TabsList>
            
            <form onSubmit={handleLogin} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input 
                  id="email" 
                  type="email" 
                  placeholder={role === "trader" ? "you@yourbusiness.com" : "admin@realfoodfestival.co.uk"}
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
                  <a href="#" className="text-sm text-primary hover:underline font-medium">Forgot password?</a>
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
                ) : (role === "organiser" ? "Sign In to Admin Panel" : role === "manager" ? "Sign In to Market Manager" : "Sign In to Trader Portal")}
              </Button>
            </form>
          </Tabs>

          {role === "trader" && (
            <>
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-muted"></span>
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">New Trader?</span>
                </div>
              </div>

              <Link href="/register">
                <Button
                  variant="outline"
                  className="w-full h-11 border-primary/20 hover:bg-primary/5 text-primary"
                  data-testid="button-register"
                >
                  Register Interest
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
