import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase, UserProfile } from '../lib/supabase';

interface AuthContextType {
  user: UserProfile | null;
  accessToken: string | null;
  loading: boolean;
  login: (email: string, password: string, robloxUsername: string) => Promise<{ success: boolean; error?: string }>;
  signup: (email: string, password: string, name: string, robloxUsername: string) => Promise<{ success: boolean; needsConfirmation?: boolean; error?: string }>;
  primeVerified: boolean;
  submitPrime: (limit: number) => Promise<{ success: boolean; error?: string }>;
  addRobloxUsername: (username: string) => Promise<{ success: boolean; error?: string }>;
  verifyOtp: (email: string, token: string, type: 'signup' | 'recovery') => Promise<{ success: boolean; userId?: string; error?: string }>;
  sendForgotOtp: (email: string) => Promise<{ success: boolean; error?: string }>;
  updatePassword: (password: string, recoveryUserId: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [primeKey, setPrimeKey] = useState<string>();
  const accountKey = user?.robloxUsername ? `${user.id}:${user.robloxUsername.toLowerCase()}` : undefined;

  useEffect(() => {
    if (!accountKey) return;
    const controller = new AbortController();
    void supabase.rpc('has_store_prime').abortSignal(controller.signal).then(({ data }) => {
      if (!controller.signal.aborted) setPrimeKey(data === true ? accountKey : undefined);
    });
    return () => controller.abort();
  }, [accountKey]);

  async function submitPrime(limit: number) {
    if (!accountKey) return { success: false, error: 'Add your Roblox username to your profile before checking Prime eligibility.' };
    const { data, error } = await supabase.rpc('submit_store_prime', { reported_limit: limit });
    if (error) return { success: false, error: 'Couldn’t save your Prime status. Please try again later.' };
    if (data === true) {
      setPrimeKey(accountKey);
      return { success: true };
    }
    return { success: false, error: 'Your reported daily limit must be at least 5,000 Robux.' };
  }

  async function addRobloxUsername(value: string) {
    const username = value.trim();
    if (!user || user.robloxUsername) return { success: false, error: 'Sign in to an account without a Roblox username first.' };
    if (!/^[a-z0-9_]{3,20}$/i.test(username)) {
      return { success: false, error: 'Enter a Roblox username with 3–20 letters, numbers, or underscores.' };
    }
    const userId = user.id;
    try {
      const { data, error } = await supabase.auth.updateUser({ data: { roblox_username: username } });
      if (error || data.user?.id !== userId) return { success: false, error: 'Couldn’t save your Roblox username. Please try again.' };
      setUser(current => current?.id === userId ? { ...current, robloxUsername: username } : current);
      return { success: true };
    } catch {
      return { success: false, error: 'Couldn’t save your Roblox username. Please try again.' };
    }
  }

  useEffect(() => {
    checkSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        setAccessToken(session.access_token);
        setUser({
          id: session.user.id,
          email: session.user.email ?? '',
          name: session.user.user_metadata?.name ?? session.user.email?.split('@')[0] ?? 'User',
          robloxUsername: session.user.user_metadata?.roblox_username,
          createdAt: session.user.created_at,
        });
      } else {
        setUser(null);
        setPrimeKey(undefined);
        setAccessToken(null);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function checkSession() {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();

      if (session?.access_token) {
        setAccessToken(session.access_token);
        await fetchUserProfile(session.access_token);
      }
    } catch (error) {
      console.error('Error checking session:', error);
    } finally {
      setLoading(false);
    }
  }

  async function fetchUserProfile(_token: string) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUser({
          id: user.id,
          email: user.email ?? '',
          name: user.user_metadata?.name ?? user.email?.split('@')[0] ?? 'User',
          robloxUsername: user.user_metadata?.roblox_username,
          createdAt: user.created_at,
        });
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  }

  async function signup(email: string, password: string, name: string, robloxUsername: string) {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name, roblox_username: robloxUsername.trim() } }
      });

      if (error) {
        return { success: false, error: error.message };
      }

      if (data.session) {
        setAccessToken(data.session.access_token);
        setUser({ id: data.user!.id, email: email, name, robloxUsername: robloxUsername.trim(), createdAt: new Date().toISOString() });
        return { success: true };
      }

      // Email confirmation required — treat as success but not logged in
      if (data.user) {
        return { success: true, needsConfirmation: true };
      }

      return { success: false, error: 'Signup failed' };
    } catch (error) {
      console.error('Signup error:', error);
      return { success: false, error: 'Network error during signup' };
    }
  }

  async function login(email: string, password: string, robloxUsername: string) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { success: false, error: error.message };
      if (data.session) {
        if (data.user.user_metadata?.roblox_username !== robloxUsername.trim()) {
          const { error: profileError } = await supabase.auth.updateUser({ data: { roblox_username: robloxUsername.trim() } });
          if (profileError) {
            await supabase.auth.signOut();
            return { success: false, error: 'Couldn’t save your Roblox username. Please try again.' };
          }
        }
        return { success: true };
      }
      return { success: false, error: 'Login failed' };
    } catch {
      return { success: false, error: 'Network error during login' };
    }
  }

  async function verifyOtp(email: string, token: string, type: 'signup' | 'recovery') {
    try {
      const { data, error } = await supabase.auth.verifyOtp({ email, token, type });
      if (error) return { success: false, error: error.message };
      if (!data.session?.user) return { success: false, error: 'Could not verify this code. Request a new one and try again.' };
      return { success: true, userId: data.session.user.id };
    } catch {
      return { success: false, error: 'Verification failed' };
    }
  }

  async function sendForgotOtp(email: string) {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
      if (error) return { success: false, error: error.message };
      return { success: true };
    } catch {
      return { success: false, error: 'Failed to send code' };
    }
  }

  async function updatePassword(password: string, recoveryUserId: string) {
    try {
      const { data } = await supabase.auth.getSession();
      if (!recoveryUserId || data.session?.user.id !== recoveryUserId) {
        return { success: false, error: 'Your recovery session changed. Close this form and request a new code.' };
      }
      const { error } = await supabase.auth.updateUser({ password });
      if (error) return { success: false, error: error.message };
      return { success: true };
    } catch {
      return { success: false, error: 'Failed to update password' };
    }
  }

  async function logout() {
    await supabase.auth.signOut();
    setUser(null);
    setAccessToken(null);
  }

  return (
    <AuthContext.Provider value={{ user, accessToken, loading, login, signup, verifyOtp, sendForgotOtp, updatePassword, logout, primeVerified: Boolean(accountKey && accountKey === primeKey), submitPrime, addRobloxUsername }}>
      {children}
    </AuthContext.Provider>
  );
}

const noop = async () => ({ success: false, error: 'Not initialized' });

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    return {
      user: null, accessToken: null, loading: false,
      login: noop, signup: noop, verifyOtp: noop,
      sendForgotOtp: noop, updatePassword: noop,
      logout: async () => {}, primeVerified: false, submitPrime: noop, addRobloxUsername: noop,
    };
  }
  return context;
}
