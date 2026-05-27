"use client";

import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/context";
import { Sidebar, type NavItem } from "./sidebar";
import { Header } from "./header";
import { motion, useReducedMotion } from "framer-motion";
import { fetchNotifications, markAsRead } from "@/lib/dashboard/api";
import type { ReactNode } from "react";
import type { NotificationItem } from "@/lib/dashboard/types";
import { useSidebarStore } from "@/stores/sidebar";
import { useIsMobile } from "@/hooks/use-is-mobile";

export interface ShellProps {
  children: ReactNode;
  navItems: NavItem[];
  activeItem?: string;
  userRol?: string;
}

export function Shell({
  children,
  navItems,
  activeItem,
  userRol,
}: ShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const authContext = useAuth();
  const accessToken: string | null = authContext?.tokens?.access ?? null;
  const currentPath = activeItem ?? pathname;
  const prefersReducedMotion = useReducedMotion();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const { isOpen, close } = useSidebarStore();
  const isMobile = useIsMobile();

  // Fetch notifications on mount
  useEffect(() => {
    if (!accessToken) return;

    let cancelled = false;

    fetchNotifications(accessToken)
      .then((response) => {
        if (cancelled) return;
        setNotifications(response.results);
        setUnreadCount(response.unread_count);
      })
      .catch(() => {
        // Silently fail — notifications are non-critical
        if (!cancelled) {
          setNotifications([]);
          setUnreadCount(0);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  function handleDismiss(id: number) {
    if (!accessToken) return;

    markAsRead(accessToken, id).catch(() => {
      // Silently fail
    });

    setNotifications((prev) => prev.filter((n) => n.id !== id));
    setUnreadCount((prev) => Math.max(0, prev - 1));
  }

  function handleNavigate(item: NotificationItem) {
    if (!accessToken) return;

    markAsRead(accessToken, item.id).catch(() => {
      // Silently fail
    });

    setNotifications((prev) => prev.filter((n) => n.id !== item.id));
    setUnreadCount((prev) => Math.max(0, prev - 1));
    router.push(item.url);
  }

  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: prefersReducedMotion ? 0 : 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: {
      opacity: 0,
      y: prefersReducedMotion ? 0 : 20,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.4,
        ease: "easeOut" as const,
      },
    },
  };

  return (
    <>
      <div
        className={`dashboard-grid${isMobile && isOpen ? " sidebar-mobile-open" : ""}`}
      >
        <Sidebar
          navItems={navItems}
          activeItem={currentPath}
          userRol={userRol}
        />
        <Header
          notificationCount={unreadCount}
          notifications={notifications}
          onDismiss={handleDismiss}
          onNavigate={handleNavigate}
        />
        <motion.main
          data-testid="dashboard-content"
          className="dashboard-content"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {Array.isArray(children)
            ? children.map((child, index) => (
                <motion.div key={index} variants={itemVariants}>
                  {child}
                </motion.div>
              ))
            : <motion.div variants={itemVariants}>{children}</motion.div>}
        </motion.main>
      </div>

      {/* Mobile backdrop */}
      {isMobile && isOpen && (
        <div
          data-testid="sidebar-backdrop"
          className="sidebar-backdrop"
          onClick={close}
          aria-hidden="true"
          role="presentation"
        />
      )}
    </>
  );
}
