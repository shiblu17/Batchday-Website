import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User } from "@supabase/supabase-js";
import { isSuperAdminEmail } from "@/lib/constants";
import {
  getModeratorSession,
  clearModeratorSession,
  checkHasAccess,
  type ModeratorUser,
  type AdminSectionKey,
} from "@/utils/adminPermissionsService";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [moderatorProfile, setModeratorProfile] = useState<ModeratorUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Moderator Session Check
    const modSession = getModeratorSession();
    if (modSession) {
      setUser({ id: modSession.id, email: modSession.email } as User);
      setModeratorProfile(modSession);
      setIsAdmin(true);
      setIsSuperAdmin(false);
      setLoading(false);
      return;
    }

    // 2. Supabase Auth Subscription
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        const currentUser = session?.user ?? null;
        setUser(currentUser);

        if (currentUser) {
          const isSuper = isSuperAdminEmail(currentUser.email);
          const { data } = await supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", currentUser.id)
            .eq("role", "admin")
            .maybeSingle();

          setIsAdmin(!!data || isSuper);
          setIsSuperAdmin(isSuper);
        } else {
          setIsAdmin(false);
          setIsSuperAdmin(false);
        }
        setLoading(false);
      }
    );

    // Initial Supabase Session Check
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);

      if (currentUser) {
        const isSuper = isSuperAdminEmail(currentUser.email);
        const { data } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", currentUser.id)
          .eq("role", "admin")
          .maybeSingle();

        setIsAdmin(!!data || isSuper);
        setIsSuperAdmin(isSuper);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    localStorage.removeItem("ju52_admin_login");
    localStorage.removeItem("ju52_admin_session");
    clearModeratorSession();
    await supabase.auth.signOut().catch(() => {});
    window.location.href = "/admin/login";
  };

  const hasAccess = (sectionKey: AdminSectionKey): boolean => {
    if (isSuperAdmin) return true;
    return checkHasAccess(user?.email, sectionKey, moderatorProfile);
  };

  return {
    user,
    isAdmin,
    isSuperAdmin,
    moderatorProfile,
    hasAccess,
    loading,
    signOut,
  };
}
