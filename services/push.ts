import { apiPost } from "./client";
export function savePushToken(email: string, token: string) {
  return apiPost("/me/push-token", { email, token });
}
