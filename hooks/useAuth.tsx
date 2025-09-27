// hooks/useAuth.tsx
import * as SecureStore from "expo-secure-store";
import React, { createContext, useContext, useEffect, useState } from "react";
import { login, me, register, User } from "../services/auth"; // register eklendi

type AuthCtx = {
  user: User | null;
  token: string | null;
  signIn: (email: string, password: string) => Promise<User>; 
  signUp: (payload: any) => Promise<void>;      
  signOut: () => Promise<void>;
  refreshMe: () => Promise<void>;
};

const Ctx = createContext<AuthCtx>({} as any);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);

  const saveToken = async (t: string | null) => {
    setToken(t);
    if (t) await SecureStore.setItemAsync("token", t);
    else await SecureStore.deleteItemAsync("token");
  };

  const refreshMe = async () => {
    if (!token) return;
    const u = await me(token);
    setUser(u);
  };

  const signIn = async (email: string, password: string) => {
    const { token, user } = await login(email, password);
    await saveToken(token);

    const freshUser = await me(token);
    setUser(freshUser);

    return freshUser ?? user;
  };

  const signUp = async (payload: any) => {
    const { token } = await register(payload); // /users
    await saveToken(token);
    await refreshMe();
  };

  const signOut = async () => {
    await saveToken(null);
    setUser(null);
  };

  useEffect(() => {
    (async () => {
      const t = await SecureStore.getItemAsync("token");
      if (t) {
        setToken(t);
        try { await refreshMe(); } catch {}
      }
    })();
  }, []);

  return (
    <Ctx.Provider value={{ user, token, signIn, signUp, signOut, refreshMe }}>
      {children}
    </Ctx.Provider>
  );
}
export const useAuth = () => useContext(Ctx);