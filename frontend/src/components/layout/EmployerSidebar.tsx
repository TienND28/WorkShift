import { useState } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  Building2,
  ClipboardList,
  FilePlus2,
  Home,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  User,
  Layers,
  Settings,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export function EmployerSidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();

  // Keep configuration menu open if we are currently on one of its sub-pages
  const configPaths = [
    "/profile/organization/positions",
    "/profile/organization",
    "/profile/employer"
  ];
  const isCurrentlyOnConfig = configPaths.some(path => location.pathname.startsWith(path));
  const [isConfigOpen, setIsConfigOpen] = useState(isCurrentlyOnConfig);

  const mainNavItems = [
    { label: "Tổng quan", path: "/employer/dashboard", icon: LayoutDashboard },
    { label: "Bài đăng", path: "/employer/job-postings", icon: ClipboardList },
    { label: "Tạo bài đăng", path: "/employer/job-postings/new", icon: FilePlus2 },
  ];

  const configNavItems = [
    { label: "Cơ cấu bộ phận", path: "/profile/organization/positions", icon: Layers },
    { label: "Thông tin doanh nghiệp", path: "/profile/organization", icon: Building2 },
    { label: "Thông tin cá nhân", path: "/profile/employer", icon: User },
  ];

  return (
    <aside className="hidden h-dvh w-[260px] shrink-0 bg-[#0F172A] border-r border-slate-800 lg:sticky lg:top-0 lg:block text-slate-300">
      <div className="flex h-full flex-col">
        {/* Header */}
        <button
          type="button"
          onClick={() => navigate("/employer/dashboard")}
          className="flex h-16 items-center gap-3 border-b border-slate-800 px-5 text-left hover:bg-slate-800/30 transition-colors"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#00B14F] text-white font-black text-xl">
            W
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-white tracking-wide">WorkShift Pro</p>
            <p className="truncate text-xs font-semibold text-slate-400">
              Nhà tuyển dụng
            </p>
          </div>
        </button>

        {/* Navigation */}
        <nav className="flex flex-1 flex-col gap-1 px-3 py-4 overflow-y-auto">
          {mainNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/employer/job-postings"}
                className={`flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-semibold transition ${
                  isActive
                    ? "bg-slate-800 text-white border-l-4 border-[#00B14F]"
                    : "text-slate-400 hover:bg-slate-800/50 hover:text-white"
                }`}
              >
                <Icon size={18} />
                {item.label}
              </NavLink>
            );
          })}

          {/* Chat/Message direct trigger */}
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("workshift:open-chat"))}
            className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-semibold text-slate-400 transition hover:bg-slate-800/50 hover:text-white text-left"
          >
            <MessageSquare size={18} />
            Tin nhắn
          </button>

          {/* Collapsible System Config Sub-menu */}
          <div className="mt-2">
            <button
              type="button"
              onClick={() => setIsConfigOpen(!isConfigOpen)}
              className={`flex h-10 w-full items-center justify-between rounded-lg px-3 text-sm font-semibold transition ${
                isCurrentlyOnConfig
                  ? "bg-slate-800 text-white border-l-4 border-[#00B14F]"
                  : "text-slate-400 hover:bg-slate-800/50 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-3">
                <Settings size={18} />
                Cấu hình hệ thống
              </span>
              {isConfigOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {isConfigOpen && (
              <div className="mt-1 ml-4 pl-3 border-l border-slate-800 flex flex-col gap-1">
                {configNavItems.map((subItem) => {
                  const isActive = location.pathname === subItem.path;
                  return (
                    <NavLink
                      key={subItem.path}
                      to={subItem.path}
                      className={`flex h-9 items-center px-3 text-xs font-semibold rounded-md transition ${
                        isActive
                          ? "text-[#00B14F] bg-slate-800/30"
                          : "text-slate-400 hover:text-white hover:bg-slate-800/20"
                      }`}
                    >
                      {subItem.label}
                    </NavLink>
                  );
                })}
              </div>
            )}
          </div>
        </nav>

        {/* Footer */}
        <div className="border-t border-slate-800 p-3 bg-slate-900/40">
          <button
            type="button"
            onClick={() => logout()}
            className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-semibold text-slate-400 hover:bg-slate-800/50 hover:text-white transition"
          >
            <LogOut size={18} />
            Đăng xuất
          </button>
        </div>
      </div>
    </aside>
  );
}
