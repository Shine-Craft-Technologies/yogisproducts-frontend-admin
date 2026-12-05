/** Mirrors backend/libs/contracts/src/admin/patterns.ts's DashboardSummaryResponse. */
export interface DashboardSummaryResponse {
  range: string;
  activeProductCount: number;
  monthlyRevenue: number;
  activePromoCount: number;
  ordersByDay: Array<{ date: string; orders: number; revenue: number }>;
  topProducts: Array<{
    productId: string;
    title: string;
    unitsSold: number;
    revenue: number;
  }>;
  lowStockAlerts: Array<{ productId: string; title: string; stock: number }>;
  generatedAt: string;
  cached: boolean;
}
