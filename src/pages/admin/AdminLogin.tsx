import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import { Lock, Mail } from "lucide-react";
import { isSuperAdminEmail } from "@/lib/constants";
import { authenticateModerator, ADMIN_SECTIONS } from "@/utils/adminPermissionsService";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const cleanEmail = email.trim();

    // 1. Team Moderator Check
    try {
      const mod = await authenticateModerator(cleanEmail, password);
      if (mod) {
        toast({
          title: "Moderator login successful! 🎉",
          description: `Welcome, ${mod.name}! (${mod.roleTitle})`,
        });
        const firstSection = ADMIN_SECTIONS.find((s) => mod.allowedSections?.includes(s.key));
        window.location.href = firstSection ? firstSection.url : "/admin";
        return;
      }
    } catch (err) {
      console.warn("Moderator auth check warning:", err);
    }

    // 3. Standard Supabase Auth Fallback
    const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
    if (error) {
      toast({ title: "Login failed", description: "Invalid email or password. Please try again.", variant: "destructive" });
      setLoading(false);
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      toast({ title: "Login failed", variant: "destructive" });
      setLoading(false);
      return;
    }

    const isSuperAdmin = isSuperAdminEmail(user.email);

    const { data: roleData, error: roleError } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle();

    if (roleError) {
      console.warn("User role query notice:", roleError.message);
    }

    // If verified super admin but role row not yet reflected in user_roles, try inserting it
    if (isSuperAdmin && !roleData) {
      try {
        await supabase
          .from("user_roles")
          .upsert({ user_id: user.id, role: "admin" as any });
      } catch (err) {
        console.warn("Could not upsert role:", err);
      }
    }

    if (!roleData && !isSuperAdmin) {
      await supabase.auth.signOut();
      toast({
        title: "Access denied",
        description: "You do not have admin access.",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    navigate("/admin");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-2">
            <Lock className="w-6 h-6 text-primary" />
          </div>
          <CardTitle className="font-display text-2xl">Admin Login</CardTitle>
          <CardDescription>Sign in to the JU-52 admin panel</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input id="email" type="email" placeholder="admin@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-9" required />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input id="password" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className="pl-9" required />
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Signing in..." : "Sign In"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
