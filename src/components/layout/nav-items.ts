import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  FolderTree,
  Boxes,
  Image as ImageIcon,
  Sparkles,
  Tag,
  Megaphone,
  Settings,
  Star,
  Building2,
  Users,
  ScrollText,
  DownloadCloud,
  Mail,
  KeyRound,
} from "lucide-react";

import type { UserRole } from "@/store/auth";

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  roles?: UserRole[];
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

/**
 * Section ownership (for parallel herdr agents building each route group):
 * each group below corresponds to one agent's exclusive src/app/(dashboard)/<slug>
 * directory — see docs/backend/progress/adminpanel-*.md.
 */
export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    items: [{ title: "Dashboard", href: "/dashboard", icon: LayoutDashboard, roles: ["admin", "staff"] }],
  },
  {
    label: "Orders",
    items: [{ title: "Orders", href: "/orders", icon: ShoppingCart, roles: ["admin", "staff"] }],
  },
  {
    label: "Catalog",
    items: [
      { title: "Products", href: "/catalog/products", icon: Package, roles: ["admin"] },
      { title: "Categories", href: "/catalog/categories", icon: FolderTree, roles: ["admin"] },
      { title: "Kits", href: "/catalog/kits", icon: Boxes, roles: ["admin"] },
      { title: "Scenes", href: "/catalog/scenes", icon: ImageIcon, roles: ["admin"] },
      { title: "Shop by Intention & Collection", href: "/catalog/curations", icon: Sparkles, roles: ["admin"] },
    ],
  },
  {
    label: "Pricing",
    items: [
      { title: "Promo Codes", href: "/pricing/promos", icon: Tag, roles: ["admin"] },
      { title: "Campaigns", href: "/pricing/campaigns", icon: Megaphone, roles: ["admin"] },
      { title: "Commerce Config", href: "/pricing/commerce-config", icon: Settings, roles: ["admin"] },
    ],
  },
  {
    label: "Content",
    items: [
      { title: "Reviews", href: "/content/reviews", icon: Star, roles: ["admin"] },
      { title: "B2B Enquiries", href: "/content/b2b-enquiries", icon: Building2, roles: ["admin"] },
      { title: "Offer Emails", href: "/content/newsletter", icon: Mail, roles: ["admin"] },
    ],
  },
  {
    label: "People & Ops",
    items: [
      { title: "Users", href: "/users", icon: Users, roles: ["admin"] },
      { title: "Audit & Bills", href: "/audit-log", icon: ScrollText, roles: ["admin"] },
      { title: "Exports & Backups", href: "/exports", icon: DownloadCloud, roles: ["admin"] },
      { title: "Credentials", href: "/settings/credentials", icon: KeyRound, roles: ["admin"] },
    ],
  },
];
