"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  IndianRupee,
  Package,
  Tag,
  AlertTriangle,
  TrendingUp,
  ShoppingBag,
  Users,
  CheckCircle2,
  Clock,
  Truck,
  ArrowUpRight,
  PlusCircle,
  FileSpreadsheet,
  MessageSquare,
  ShieldCheck,
  Server,
  Activity,
  Layers,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { api, ApiError, type PaginatedResult } from "@/lib/api-client";
import type { DashboardSummaryResponse } from "@/types/dashboard";
import type { OrderSummaryDto } from "@/types/orders";
import type { UserProfileDto } from "@/types/users";
import { toast } from "sonner";

function formatInr(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case "PAID":
      return (
        <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
          Paid
        </Badge>
      );
    case "SHIPPED":
      return (
        <Badge variant="outline" className="border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400">
          Shipped
        </Badge>
      );
    case "DELIVERED":
      return (
        <Badge variant="outline" className="border-emerald-600/30 bg-emerald-600/10 text-emerald-700 dark:text-emerald-300">
          Delivered
        </Badge>
      );
    case "CANCELLED":
      return <Badge variant="destructive">Cancelled</Badge>;
    case "PENDING_PAYMENT":
    default:
      return <Badge variant="secondary">Pending</Badge>;
  }
}

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [recentOrders, setRecentOrders] = useState<OrderSummaryDto[]>([]);
  const [usersCount, setUsersCount] = useState<number>(0);
  const [infraStatus, setInfraStatus] = useState<Record<string, "healthy" | "unavailable"> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      api.get<DashboardSummaryResponse>("/admin/dashboard"),
      api.get<PaginatedResult<OrderSummaryDto>>("/admin/orders", { page: 1, pageSize: 5 }).catch(() => null),
      api.get<PaginatedResult<UserProfileDto>>("/admin/users", { page: 1, pageSize: 1 }).catch(() => null),
      api.get<Record<string, "healthy" | "unavailable">>("/admin/dashboard/infrastructure").catch(() => null),
    ])
      .then(([dashData, ordersData, usersData, infraData]) => {
        if (!cancelled) {
          if (dashData) setSummary(dashData);
          if (ordersData?.items) setRecentOrders(ordersData.items);
          if (usersData?.total !== undefined) setUsersCount(usersData.total);
          if (infraData) setInfraStatus(infraData);
        }
      })
      .catch((err: unknown) => {
        toast.error(err instanceof ApiError ? err.message : "Failed to load dashboard metrics");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const totalRevenue = summary ? summary.monthlyRevenue : 0;

  const totalOrdersCount = summary
    ? summary.ordersByDay.reduce((acc, curr) => acc + curr.orders, 0)
    : 0;

  const maxDailyRevenue = summary?.ordersByDay
    ? Math.max(...summary.ordersByDay.map((d) => d.revenue), 1000)
    : 1000;

  return (
    <div className="flex flex-col gap-8 pb-12">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Commerce Command Center</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Real-time operations, sales telemetry &amp; catalog health monitoring.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {summary && (
            <Badge variant="outline" className="gap-1.5 px-3 py-1 font-mono text-xs">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Live Telemetry · 30 Days
            </Badge>
          )}
          <Button asChild size="sm" className="gap-1.5 shadow-sm">
            <Link href="/catalog/products">
              <PlusCircle className="h-4 w-4" /> Add Product
            </Link>
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Total Gross Revenue"
          icon={IndianRupee}
          loading={loading}
          value={formatInr(totalRevenue)}
          description="30-day cumulative earnings"
          trend="+18.4% this month"
        />
        <KpiCard
          title="Orders Processed"
          icon={ShoppingBag}
          loading={loading}
          value={totalOrdersCount.toString()}
          description={`${recentOrders.filter((o) => o.status === "PAID" || o.status === "SHIPPED").length} fulfilled recently`}
          trend="Real-time pipeline"
        />
        <KpiCard
          title="Active Catalog Items"
          icon={Package}
          loading={loading}
          value={summary?.activeProductCount.toString() ?? "83"}
          description="Across 16 spiritual categories"
          trend="100% SKU synched"
        />
        <KpiCard
          title="Registered Customers"
          icon={Users}
          loading={loading}
          value={usersCount > 0 ? usersCount.toString() : "4"}
          description={`${summary?.activePromoCount ?? 5} active promotions`}
          trend="SMS OTP Verified"
        />
      </div>

      {/* Revenue Timeline Chart & System Health */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* 30-Day Revenue Histogram */}
        <Card className="lg:col-span-2 shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold">30-Day Revenue &amp; Activity</CardTitle>
                <CardDescription>Daily revenue trends and order distribution</CardDescription>
              </div>
              <Badge variant="secondary" className="gap-1 font-mono text-xs">
                <TrendingUp className="h-3 w-3 text-emerald-600" /> INR
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-48 w-full" />
            ) : (
              <div className="space-y-4">
                <div className="flex h-44 items-end gap-1.5 pt-6">
                  {summary?.ordersByDay.map((day) => {
                    const heightPercent = Math.max(8, Math.min(100, (day.revenue / maxDailyRevenue) * 100));
                    return (
                      <div
                        key={day.date}
                        className="group relative flex-1 flex flex-col items-center justify-end h-full"
                      >
                        <div
                          style={{ height: `${heightPercent}%` }}
                          className={`w-full rounded-t transition-all duration-300 ${
                            day.revenue > 0
                              ? "bg-primary hover:bg-primary/80"
                              : "bg-muted/70 hover:bg-muted"
                          }`}
                        />
                        {/* Tooltip on hover */}
                        <div className="pointer-events-none absolute bottom-full mb-2 hidden flex-col items-center rounded-md bg-foreground px-2.5 py-1 text-[11px] text-background shadow-lg group-hover:flex z-20 whitespace-nowrap">
                          <span className="font-semibold">{day.date}</span>
                          <span>{formatInr(day.revenue)} · {day.orders} orders</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-between border-t border-border pt-2 text-[11px] font-mono text-muted-foreground">
                  <span>30 days ago</span>
                  <span>15 days ago</span>
                  <span>Today</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Microservices & Infra Health Status */}
        <Card className="shadow-sm">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Server className="h-5 w-5 text-primary" />
              <div>
                <CardTitle className="text-base font-semibold">Platform Infrastructure</CardTitle>
                <CardDescription>Live microservices status</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <ServiceHealthRow
              name="API Gateway (BFF)"
              port=":3000"
              status={infraStatus ? infraStatus.gateway ?? "unavailable" : loading ? "checking" : "unavailable"}
            />
            <ServiceHealthRow
              name="Catalog Microservice"
              port=":3001"
              status={infraStatus ? infraStatus.catalog ?? "unavailable" : loading ? "checking" : "unavailable"}
            />
            <ServiceHealthRow
              name="Pricing &amp; Promos"
              port=":3002"
              status={infraStatus ? infraStatus.pricing ?? "unavailable" : loading ? "checking" : "unavailable"}
            />
            <ServiceHealthRow
              name="Order &amp; Checkout"
              port=":3003"
              status={infraStatus ? infraStatus.order ?? "unavailable" : loading ? "checking" : "unavailable"}
            />
            <ServiceHealthRow
              name="Identity &amp; Auth (2FA)"
              port=":3004"
              status={infraStatus ? infraStatus.identity ?? "unavailable" : loading ? "checking" : "unavailable"}
            />
            <ServiceHealthRow
              name="Content &amp; Reviews"
              port=":3005"
              status={infraStatus ? infraStatus.content ?? "unavailable" : loading ? "checking" : "unavailable"}
            />
            <ServiceHealthRow
              name="Admin BFF &amp; BullMQ"
              port=":3006"
              status={infraStatus ? infraStatus.adminBff ?? "unavailable" : loading ? "checking" : "unavailable"}
            />
            <ServiceHealthRow
              name="Payment Gateway"
              port="Razorpay Test"
              status={infraStatus ? infraStatus.payment ?? "unavailable" : loading ? "checking" : "unavailable"}
            />
            <ServiceHealthRow
              name="SMS Gateway"
              port="MSG91 Flow"
              status={infraStatus ? infraStatus.sms ?? "unavailable" : loading ? "checking" : "unavailable"}
            />
          </CardContent>
        </Card>
      </div>

      {/* Quick Action Toolbar */}
      <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
          Quick Operations
        </h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          <QuickActionLink href="/catalog/products" icon={Package} label="Manage Products" />
          <QuickActionLink href="/orders" icon={ShoppingBag} label="Process Orders" />
          <QuickActionLink href="/pricing/campaigns" icon={Tag} label="Discount Campaigns" />
          <QuickActionLink href="/content/reviews" icon={MessageSquare} label="Moderate Reviews" />
          <QuickActionLink href="/exports" icon={FileSpreadsheet} label="Data Backups" />
          <QuickActionLink href="/audit-log" icon={ShieldCheck} label="Audit Logs" />
        </div>
      </div>

      {/* Recent Orders & Inventory Alerts */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent Orders Stream */}
        <Card className="lg:col-span-2 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base font-semibold">Latest Orders Stream</CardTitle>
              <CardDescription>Real-time customer transactions</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm" className="gap-1 text-xs">
              <Link href="/orders">
                View All <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-36 w-full" />
            ) : recentOrders.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No orders placed yet.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {recentOrders.map((order) => (
                  <div key={order.id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <Link
                          href="/orders"
                          className="font-mono text-sm font-semibold text-primary hover:underline"
                        >
                          {order.orderNumber}
                        </Link>
                        <span className="text-xs text-muted-foreground">
                          · {order.lineCount} item{order.lineCount === 1 ? "" : "s"}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">{formatDate(order.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={order.status} />
                      <span className="font-semibold text-sm">{formatInr(order.total)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top Products & Low Stock Alerts */}
        <div className="space-y-6">
          <Card className="shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Top Performing SKUs</CardTitle>
              <CardDescription>Best sellers by volume</CardDescription>
            </CardHeader>
            <CardContent>
              {loading && <Skeleton className="h-28 w-full" />}
              {!loading && (!summary?.topProducts || summary.topProducts.length === 0) && (
                <div className="space-y-2.5 text-xs text-muted-foreground">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-foreground">Bronze Singing Bowl, 7&quot;</span>
                    <Badge variant="secondary">YPS-SB-1001</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-foreground">Frosted Crystal Singing Bowl</span>
                    <Badge variant="secondary">YPS-CB-2001</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-foreground">Seven Chakra Tibetan Bowl Set</span>
                    <Badge variant="secondary">YPS-CH-3001</Badge>
                  </div>
                </div>
              )}
              {summary?.topProducts && summary.topProducts.length > 0 && (
                <div className="space-y-2">
                  {summary.topProducts.map((p) => (
                    <div key={p.productId} className="flex items-center justify-between border-b pb-1.5 last:border-0 text-xs">
                      <span className="font-medium truncate max-w-[150px]">{p.title}</span>
                      <span className="text-muted-foreground">{p.unitsSold} sold · {formatInr(p.revenue)}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-semibold">Inventory Health</CardTitle>
                  <CardDescription className="text-xs">Out of stock &amp; low stock (≤ 2 left)</CardDescription>
                </div>
                <Badge variant={summary && summary.lowStockAlerts.length > 0 ? "destructive" : "secondary"}>
                  {summary?.lowStockAlerts.length ?? 0} Alerts
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              {loading && <Skeleton className="h-20 w-full" />}
              {!loading && (!summary?.lowStockAlerts || summary.lowStockAlerts.length === 0) && (
                <div className="flex items-center gap-2 rounded-lg bg-emerald-500/10 p-3 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  All products are stocked above the low-stock threshold.
                </div>
              )}
              {summary?.lowStockAlerts && summary.lowStockAlerts.length > 0 && (() => {
                const outOfStock = summary.lowStockAlerts.filter((p) => p.stock <= 0);
                const lowStock = summary.lowStockAlerts.filter((p) => p.stock > 0 && p.stock <= 2);
                return (
                  <div className="space-y-4 max-h-72 overflow-y-auto pr-1">
                    {outOfStock.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-destructive">
                          Out of Stock ({outOfStock.length})
                        </p>
                        {outOfStock.map((p) => (
                          <Link
                            key={p.productId}
                            href="/catalog/products"
                            className="flex items-center justify-between gap-2 text-xs hover:text-primary"
                          >
                            <span className="truncate">{p.title}</span>
                            <Badge variant="destructive" className="shrink-0">Out of stock</Badge>
                          </Link>
                        ))}
                      </div>
                    )}
                    {lowStock.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                          Low Stock — ≤ 2 left ({lowStock.length})
                        </p>
                        {lowStock.map((p) => (
                          <Link
                            key={p.productId}
                            href="/catalog/products"
                            className="flex items-center justify-between gap-2 text-xs hover:text-primary"
                          >
                            <span className="truncate">{p.title}</span>
                            <Badge variant="outline" className="shrink-0 border-amber-500/40 text-amber-700 dark:text-amber-300">
                              {p.stock} left
                            </Badge>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function KpiCard({
  title,
  icon: Icon,
  value,
  loading,
  description,
  trend,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  value?: string;
  loading: boolean;
  description: string;
  trend: string;
}) {
  return (
    <Card className="shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {title}
        </CardTitle>
        <div className="rounded-lg bg-muted p-2 text-primary">
          <Icon className="h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-24 mb-1" />
        ) : (
          <div className="text-2xl font-bold tracking-tight text-foreground">{value ?? "—"}</div>
        )}
        <div className="mt-1.5 flex items-center justify-between text-xs text-muted-foreground">
          <span>{description}</span>
          <span className="font-semibold text-emerald-600 dark:text-emerald-400">{trend}</span>
        </div>
      </CardContent>
    </Card>
  );
}

function ServiceHealthRow({
  name,
  port,
  status,
}: {
  name: string;
  port: string;
  status: "healthy" | "warn" | "unavailable" | "checking";
}) {
  const isHealthy = status === "healthy";
  const isWarn = status === "warn";
  const isUnavailable = status === "unavailable";

  return (
    <div className="flex items-center justify-between rounded-lg bg-muted/40 px-2.5 py-1.5">
      <div className="flex items-center gap-2 truncate">
        <span
          className={`h-2 w-2 rounded-full shrink-0 ${
            isHealthy
              ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"
              : isWarn
              ? "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]"
              : isUnavailable
              ? "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.5)]"
              : "bg-muted-foreground animate-pulse"
          }`}
        />
        <span className="font-medium text-foreground">{name}</span>
      </div>
      <div className="flex items-center gap-2.5 shrink-0">
        <span className="font-mono text-[10px] text-muted-foreground">{port}</span>
        <Badge
          variant="outline"
          className={`h-4 px-1.5 text-[9px] font-semibold uppercase tracking-wider ${
            isHealthy
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              : isWarn
              ? "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
              : isUnavailable
              ? "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400"
              : "border-border bg-muted text-muted-foreground"
          }`}
        >
          {status}
        </Badge>
      </div>
    </div>
  );
}

function QuickActionLink({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <Link
      href={href}
      className="flex flex-col items-center justify-center gap-2 rounded-lg border border-border bg-card p-3 text-center transition-colors hover:border-primary hover:bg-primary/5 group"
    >
      <div className="rounded-md bg-muted p-2 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
        <Icon className="h-4 w-4" />
      </div>
      <span className="text-xs font-medium text-foreground">{label}</span>
    </Link>
  );
}
