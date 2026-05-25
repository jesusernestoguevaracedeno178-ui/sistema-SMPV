"use client";

import { usePathname } from "next/navigation";
import { Sidebar, type NavItem } from "./sidebar";
import { Header } from "./header";
import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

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
  const currentPath = activeItem ?? pathname;
  const prefersReducedMotion = useReducedMotion();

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
    <div className="dashboard-grid">
      <Sidebar
        navItems={navItems}
        activeItem={currentPath}
        userRol={userRol}
      />
      <Header />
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
  );
}
