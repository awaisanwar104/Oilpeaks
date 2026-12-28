import {
  LayoutDashboard,
  Zap,
  Package,
  Car,
  TrendingUp,
  ReceiptText,
  Receipt,
  BarChart3,
  FileSpreadsheet,
  Truck,
  ShoppingCart,
  BellRing,
  Settings,
  ScrollText,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

export const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Quick POS", href: "/pos", icon: Zap },
  { label: "Products & Stock", href: "/products", icon: Package },
  { label: "Vehicles & Khata", href: "/vehicles", icon: Car },
  { label: "Service Reminders", href: "/reminders", icon: BellRing },
  { label: "Sales", href: "/incomes", icon: TrendingUp },
  { label: "Invoices", href: "/invoices", icon: ReceiptText },
  { label: "Profit & Expenses", href: "/expenses", icon: Receipt },
  { label: "Suppliers", href: "/suppliers", icon: Truck },
  { label: "Purchases", href: "/purchases", icon: ShoppingCart },
  { label: "Analytics", href: "/analytics", icon: BarChart3 },
  { label: "Reports & Export", href: "/reports", icon: FileSpreadsheet },
  { label: "Activity Log", href: "/activity", icon: ScrollText },
  { label: "Settings", href: "/settings", icon: Settings },
];
