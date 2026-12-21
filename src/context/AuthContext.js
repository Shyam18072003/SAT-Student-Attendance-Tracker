import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { isSupabaseConfigured, supabase } from "../config/supabaseConfig";
import { appendUserActivity } from "../services/userDataService";

export const AuthContext = createContext({});

const isAdminUser = (authUser, profile) =>
  authUser?.app_metadata?.role === "admin" ||
  authUser?.app_metadata?.pyq_admin === true ||
  profile?.role === "admin";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [isBlocked, setIsBlocked] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const profileChannelRef = useRef(null);

  const refreshProfile = useCallback(async (authUser) => {
    if (!supabase || !authUser?.id) return;
    const { data, error } = await supabase
      .from("user_profiles")
      .select(
        "id, display_name, phone, avatar_path, role, is_blocked, created_at, updated_at",
      )
      .eq("id", authUser.id)
      .maybeSingle();
    if (error) {
      console.warn("Could not load Supabase user profile:", error.message);
      setProfile(null);
      setIsBlocked(false);
      setIsAdmin(isAdminUser(authUser, null));
      setLoading(false);
      return;
    }
    setProfile(data);
    setIsBlocked(data?.is_blocked === true);
    setIsAdmin(isAdminUser(authUser, data));
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return undefined;
    }

    let mounted = true;
    const cleanupProfileChannel = () => {
      if (profileChannelRef.current) {
        supabase.removeChannel(profileChannelRef.current);
        profileChannelRef.current = null;
      }
    };
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const authUser = session?.user || null;
      setUser(authUser);
      setLoading(Boolean(authUser));
      cleanupProfileChannel();

      if (!authUser) {
        setProfile(null);
        setIsBlocked(false);
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      setIsAdmin(isAdminUser(authUser, null));
      // Defer network work until after the auth callback releases Supabase's auth lock.
      setTimeout(() => {
        if (mounted) refreshProfile(authUser);
      }, 0);
      profileChannelRef.current = supabase
        .channel(`profile:${authUser.id}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "user_profiles",
            filter: `id=eq.${authUser.id}`,
          },
          () => refreshProfile(authUser),
        )
        .subscribe();
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
      cleanupProfileChannel();
    };
  }, [refreshProfile]);

  const login = useCallback(async (email, password) => {
    if (!supabase || !isSupabaseConfigured) {
      throw new Error(
        "Supabase is not configured. Add the project URL and publishable key to .env, then restart Expo.",
      );
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw error;
    if (data.user) {
      try {
        await appendUserActivity(data.user.id, "sign_in");
      } catch (activityError) {
        console.warn(
          "Login succeeded, but activity logging failed:",
          activityError.message,
        );
      }
    }
    return data;
  }, []);

  const signup = useCallback(async ({ email, password, displayName }) => {
    if (!supabase || !isSupabaseConfigured) {
      throw new Error(
        "Supabase is not configured. Add the project URL and publishable key to .env, then restart Expo.",
      );
    }
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { display_name: displayName.trim() } },
    });
    if (error) throw error;
    return { ...data, requiresEmailConfirmation: !data.session };
  }, []);

  const updateUserProfile = useCallback(
    async (displayName) => {
      if (!supabase || !user?.id)
        throw new Error("Sign in before updating your profile.");
      const cleanName = String(displayName || "").trim();
      if (!cleanName) throw new Error("Profile name cannot be empty.");
      const { data, error } = await supabase
        .from("user_profiles")
        .update({ display_name: cleanName })
        .eq("id", user.id)
        .select(
          "id, display_name, phone, avatar_path, role, is_blocked, created_at, updated_at",
        )
        .single();
      if (error)
        throw new Error(
          error.message || "Could not update your Supabase profile.",
        );
      setProfile(data);
      setIsBlocked(data.is_blocked === true);
      setIsAdmin(isAdminUser(user, data));
      return data;
    },
    [user],
  );

  const logout = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const {
        data: { user: activeUser },
      } = await supabase.auth.getUser();
      if (activeUser) {
        try {
          await appendUserActivity(activeUser.id, "sign_out");
        } catch (activityError) {
          console.warn(
            "Could not record sign-out activity:",
            activityError.message,
          );
        }
      }
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isBlocked,
        isAdmin,
        loading,
        login,
        signup,
        updateUserProfile,
        logout,
        isSupabaseConfigured,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
