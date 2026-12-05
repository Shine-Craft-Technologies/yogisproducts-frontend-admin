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

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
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
    items: [{ title: "Dashboard", href: "/dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Orders",
    items: [{ title: "Orders", href: "/orders", icon: ShoppingCart }],
  },
  {
    label: "Catalog",
    items: [
      { title: "Products", href: "/catalog/products", icon: Package },
      { title: "Categories", href: "/catalog/categories", icon: FolderTree },
      { title: "Kits", href: "/catalog/kits", icon: Boxes },
      { title: "Scenes", href: "/catalog/scenes", icon: ImageIcon },
      { title: "Shop by Intention & Collection", href: "/catalog/curations", icon: Sparkles },
    ],
  },
  {
    label: "Pricing",
    items: [
      { title: "Promo Codes", href: "/pricing/promos", icon: Tag },
      { title: "Campaigns", href: "/pricing/campaigns", icon: Megaphone },
      { title: "Commerce Config", href: "/pricing/commerce-config", icon: Settings },
    ],
  },
  {
    label: "Content",
    items: [
      { title: "Reviews", href: "/content/reviews", icon: Star },
      { title: "B2B Enquiries", href: "/content/b2b-enquiries", icon: Building2 },
      { title: "Offer Emails", href: "/content/newsletter", icon: Mail },
    ],
  },
  {
    label: "People & Ops",
    items: [
      { title: "Users", href: "/users", icon: Users },
      { title: "Audit Log", href: "/audit-log", icon: ScrollText },
      { title: "Exports & Backups", href: "/exports", icon: DownloadCloud },
      { title: "Credentials", href: "/settings/credentials", icon: KeyRound },
    ],
  },
];
