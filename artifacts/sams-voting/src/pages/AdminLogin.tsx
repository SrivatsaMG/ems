import { useState } from "react";
import { useLocation } from "wouter";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default function AdminLogin() {
  const [password, setPassword] = useState("");
  const [, setLocation] = useLocation();
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Invalid credentials");
      }

      localStorage.setItem("sams_admin_token", data.token);
      setLocation("/admin/dashboard");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/8 via-background to-background pointer-events-none -z-10" />

      <Card className="w-full max-w-md border-border/50 bg-card/80 backdrop-blur-xl">
        <CardHeader className="text-center pb-2">
          <div className="flex items-center justify-center gap-4 mb-4">
            <img src="/sams-logo.png" alt="SAMS Logo" className="w-14 h-14 rounded-lg shadow-lg shadow-primary/20" />
          </div>
          <div className="mx-auto bg-primary/10 w-14 h-14 rounded-full flex items-center justify-center mb-3 border border-primary/20">
            <Lock className="w-7 h-7 text-primary" />
          </div>
          <CardTitle className="text-2xl">Admin Portal</CardTitle>
          <CardDescription>Restricted Access — SAMS Network</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Input
                type="password"
                placeholder="Enter access code..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="font-mono text-center text-lg h-14"
                autoFocus
              />
            </div>
            {error && (
              <p className="text-destructive text-sm text-center font-medium animate-in fade-in">
                {error}
              </p>
            )}
            <Button type="submit" className="w-full h-12" disabled={isLoading || !password}>
              {isLoading ? "AUTHENTICATING..." : "AUTHORIZE"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
