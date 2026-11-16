import {
  BarChart3,
  CalendarDays,
  CircleDollarSign,
  Dumbbell,
  Pill,
  Settings,
  Sun,
  ListChecks,
  type LucideIcon,
} from "lucide-react";

export type NavigationItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export const navigationItems: NavigationItem[] = [
  { href: "/today", label: "Today", icon: Sun },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/trackers", label: "Trackers", icon: ListChecks },
  { href: "/medications", label: "Medications", icon: Pill },
  { href: "/gym", label: "Gym", icon: Dumbbell },
  { href: "/finance", label: "Finance", icon: CircleDollarSign },
  { href: "/insights", label: "Insights", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];
