import type { AuthUser, ProfileType } from "@/features/auth/types/auth.types";
import { needsOnboarding, onboardingHomePath } from "@/lib/onboarding";

export function requiredProfileForPath(path: string): ProfileType | null {
  if (
    [
      "/employer/",
      "/profile/employer",
      "/profile/organization",
      "/onboarding/employer",
    ].some((prefix) => path.startsWith(prefix))
  )
    return "EMPLOYER";
  if (
    ["/worker/", "/applications", "/profile/worker", "/onboarding/worker"].some(
      (prefix) => path.startsWith(prefix),
    )
  )
    return "WORKER";
  return null;
}

export function accountHomePath(user: AuthUser): string {
  if (user.isSystemAdmin) return "/admin";
  if (needsOnboarding(user)) return onboardingHomePath(user);
  return user.profileTypes.includes("EMPLOYER")
    ? "/employer/dashboard"
    : "/jobs/casual";
}
function returnUrl(value?: string | null) {
  if (
    !value?.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /\s/.test(value)
  )
    return null;
  const origin = "https://workshift.invalid";
  const url = new URL(value, origin);
  if (
    url.origin !== origin ||
    url.pathname.startsWith("//") ||
    /^\/(?:employers\/|admin\/)?(?:login|register)\/?$/i.test(url.pathname)
  )
    return null;
  return url;
}

export function loginPath(
  profileType: ProfileType,
  next?: string,
  registering = false,
): string {
  const path =
    (profileType === "EMPLOYER" ? "/employers" : "") +
    (registering ? "/register" : "/login");
  return returnUrl(next) && next
    ? path + "?" + new URLSearchParams({ next })
    : path;
}

export function safeReturnPath(value: string | null, user: AuthUser): string {
  const url = returnUrl(value);
  if (!url) return accountHomePath(user);
  const requiredRole = requiredProfileForPath(url.pathname);
  if (requiredRole && !user.profileTypes.includes(requiredRole))
    return accountHomePath(user);
  if (
    (url.pathname === "/admin" || url.pathname.startsWith("/admin/")) &&
    !user.isSystemAdmin
  )
    return accountHomePath(user);
  return url.pathname + url.search + url.hash;
}
