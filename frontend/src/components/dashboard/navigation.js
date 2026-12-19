import {
  LayoutDashboard,
  Users,
  Building2,
  CalendarCheck,
  CalendarDays,
  Wallet,
  ClipboardList,
  ChartNoAxesCombined,
  Bell,
  Settings,
  GraduationCap,
  BriefcaseBusiness,
  UserRoundPlus,
  Trophy,
  Headphones,
  Bot,
  DoorOpen,
  FileText,
} from "lucide-react"

import { Receipt as ExpensesIcon } from "lucide-react"

import { CalendarClock as RostersIcon } from "lucide-react"

import { HeartHandshake as EngagementIcon } from "lucide-react"

import { Laptop as AssetsIcon } from "lucide-react"

import { Network as OrganizationIcon } from "lucide-react"

import { CalendarRange as CalendarIcon } from "lucide-react"

import { ListChecks as WorkflowsIcon } from "lucide-react"

import { TrendingUp as TrendsIcon } from "lucide-react"

import { ShieldCheck as PrivacyIcon } from "lucide-react"

const groups = {
  Workspace: ["Dashboard", "Tasks", "Notifications", "Calendar", "AI Assistant"],
  "Time and pay": ["Attendance", "Leave Management", "Rosters", "Payroll", "Expenses"],
  People: [
    "Employees",
    "Departments",
    "Organization",
    "Engagement",
    "Recruitment",
    "Onboarding",
    "My Exit",
    "Offboarding",
  ],
  Development: ["Learning", "Performance"],
  Resources: ["Documents", "Assets", "Helpdesk"],
  Insights: ["Reports", "Workflows", "Trends"],
  Account: ["Settings", "Privacy"],
}
export function navigation(user) {
  const menuItems = [
    {
      name: "Dashboard",
      icon: LayoutDashboard,
    },
    {
      name: "Employees",
      icon: Users,
      roles: ["Admin", "HR", "Manager"],
    },
    {
      name: "Departments",
      icon: Building2,
      roles: ["Admin", "HR", "Manager"],
    },
    {
      name: "Attendance",
      icon: CalendarCheck,
    },
    {
      name: "Leave Management",
      icon: CalendarDays,
    },
    {
      name: "Payroll",
      icon: Wallet,
    },
    {
      name: "Tasks",
      icon: ClipboardList,
    },
    {
      name: "Recruitment",
      icon: BriefcaseBusiness,
    },
    {
      name: user.role === "Employee" ? "My Exit" : "Offboarding",
      icon: DoorOpen,
    },
    {
      name: "Documents",
      icon: FileText,
    },
    {
      name: "Onboarding",
      icon: UserRoundPlus,
    },
    {
      name: "Performance",
      icon: Trophy,
    },
    {
      name: "Learning",
      icon: GraduationCap,
    },
    {
      name: "Reports",
      icon: ChartNoAxesCombined,
      roles: ["Admin", "HR", "Manager"],
    },
    {
      name: "Helpdesk",
      icon: Headphones,
    },
    {
      name: "AI Assistant",
      icon: Bot,
    },
    {
      name: "Notifications",
      icon: Bell,
    },
    { name: "Expenses", icon: ExpensesIcon },
    { name: "Rosters", icon: RostersIcon },
    { name: "Engagement", icon: EngagementIcon },
    { name: "Assets", icon: AssetsIcon },
    { name: "Organization", icon: OrganizationIcon },
    { name: "Calendar", icon: CalendarIcon },
    { name: "Workflows", icon: WorkflowsIcon, roles: ["Admin", "HR"] },
    { name: "Trends", icon: TrendsIcon, roles: ["Admin", "HR"] },
    { name: "Privacy", icon: PrivacyIcon },
    {
      name: "Settings",
      icon: Settings,
    },
  ]

  const visibleMenus = menuItems.filter((item) => !item.roles || item.roles.includes(user.role))

  const items = new Map(visibleMenus.map((item) => [item.name, item]))
  return Object.entries(groups)
    .map(([title, names]) => ({ title, items: names.map((name) => items.get(name)).filter(Boolean) }))
    .filter((group) => group.items.length)
}
