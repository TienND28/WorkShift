import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import "../home.css";

export function PublicLayout() {
  const { hydrate } = useAuth();
  const location = useLocation();
  useEffect(() => {
    void hydrate();
  }, [hydrate]);
  useEffect(() => {
    if (location.hash) {
      const timer = window.setTimeout(
        () =>
          document
            .getElementById(location.hash.slice(1))
            ?.scrollIntoView({ behavior: "smooth" }),
        80,
      );
      return () => window.clearTimeout(timer);
    }
    window.scrollTo(0, 0);
  }, [location.pathname, location.hash]);
  const employer =
    /^\/employers(?:\/|$)/.test(location.pathname) ||
    (["/login", "/register"].includes(location.pathname) &&
      new URLSearchParams(location.search).get("role") === "employer");
  return (
    <div className="public-site">
      <SiteHeader audience={employer ? "employer" : "worker"} />
      <Outlet />
      {!/\/(?:login|register)\/?$/.test(location.pathname) && <SiteFooter audience={employer ? "employer" : "worker"} />}
    </div>
  );
}
