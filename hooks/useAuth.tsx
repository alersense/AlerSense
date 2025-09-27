import * as SecureStore from "expo-secure-store";
import React, { createContext, useContext, useEffect, useState } from "react";
import { login, me, register, User } from "../services/auth";
import { savePushToken } from "../services/push"; // push token’ı backend’e kaydetme
import { registerForPushNotificationsAsync } from "../utils/notifications"; // push token alma helper’ı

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

  // token’ı SecureStore’a kaydet/sil
  const saveToken = async (t: string | null) => {
    setToken(t);
    if (t) await SecureStore.setItemAsync("token", t);
    else await SecureStore.deleteItemAsync("token");
  };

  // /me endpoint’in varsa buradan güncel user çekebilirsin
  const refreshMe = async () => {
    if (!token) return;
    const u = await me(token);
    setUser(u);
  };

  // login: token ve user döndürür
  const signIn = async (email: string, password: string): Promise<User> => {
    const { token: tkn, user: u } = await login(email, password);
    await saveToken(tkn ?? null);
    setUser(u);
    return u;
  };

  const signUp = async (payload: any) => {
    const { token: tkn } = await register(payload);
    await saveToken(tkn ?? null);
    await refreshMe();
  };

  const signOut = async () => {
    await saveToken(null);
    setUser(null);
  };

  // Uygulama açıldığında stored token’ı oku
  useEffect(() => {
    (async () => {
      const t = await SecureStore.getItemAsync("token");
      if (t) {
        setToken(t);
        try {
          await refreshMe();
        } catch {}
      }
    })();
  }, []);

  // Kullanıcı login olduğunda push token alıp backend’e gönder
  useEffect(() => {
    (async () => {
      if (user?.email) {
        const expoToken = await registerForPushNotificationsAsync();
        if (expoToken) {
          await savePushToken(user.email, expoToken);
        }
      }
    })();
  }, [user]);

  return (
    <Ctx.Provider value={{ user, token, signIn, signUp, signOut, refreshMe }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
