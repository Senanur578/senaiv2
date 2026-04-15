"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Camera, LayoutDashboard, ImagePlus, History, Settings, LogOut, Users, CreditCard, Zap } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const NAV_ITEMS = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Stüdyo", href: "/studio", icon: ImagePlus },
  { name: "Geçmiş", href: "/history", icon: History },
  { name: "Mankenler", href: "/studio/mannequin", icon: Users },
  { name: "Fiyatlar", href: "/pricing", icon: CreditCard },
  { name: "Ayarlar", href: "/settings", icon: Settings },
];

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { logout, isAuthenticated, isLoading, user } = useAuth();
  const router = useRouter();

  // Yetkisiz erişim kontrolü
  React.useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, isLoading, router]);

  if (!isAuthenticated) return null; // Yüklenme/yönlendirme sırasında içeriği gösterme

  return (
    <div className="flex h-screen bg-background overflow-hidden text-foreground">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-card flex-shrink-0 flex flex-col justify-between">
        <div>
          <div className="h-16 flex items-center px-6 border-b border-border">
            <Link href="/dashboard" className="flex items-center gap-2 font-semibold text-lg tracking-tight">
              <Camera className="w-6 h-6 text-foreground" />
              <span>Product Studio</span>
            </Link>
          </div>
          <nav className="p-4 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = pathname.startsWith(item.href) && (item.href !== "/studio" || pathname === "/studio");
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActive || (item.name === "Stüdyo" && pathname.startsWith("/studio/") && pathname !== "/studio/mannequin")
                      ? "bg-secondary text-secondary-foreground"
                      : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>
        
        <div className="p-4 border-t border-border">
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Çıkış Yap
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 border-b border-border bg-background flex items-center justify-end px-8 flex-shrink-0">
           <div className="flex items-center gap-4">
             <Link href="/pricing" className="flex items-center gap-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 px-3 py-1.5 rounded-full text-sm font-semibold transition-colors">
               <Zap className="w-4 h-4" />
               {(user?.credits || 0).toFixed(1)} Kredi
             </Link>
             <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center font-bold text-sm">
               {user?.name?.charAt(0).toUpperCase() || "U"}
             </div>
           </div>
        </header>
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
