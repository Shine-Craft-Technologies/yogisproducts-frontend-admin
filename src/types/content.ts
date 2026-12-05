/** Mirrors backend/libs/contracts/src/content/patterns.ts's Review status union. */
export type ReviewStatus = "pending" | "approved" | "rejected";

/** Mirrors backend/apps/content-service's Review model (generated Prisma client). */
export interface Review {
  id: string;
  productId: string;
  userId: string | null;
  author: string;
  rating: number;
  title: string | null;
  body: string;
  status: ReviewStatus;
  createdAt: string;
}

/** Mirrors backend/libs/contracts/src/content/patterns.ts's B2bEnquiryStatusValue. */
export type B2bEnquiryStatus = "new" | "contacted" | "closed";

/** Mirrors backend/apps/content-service's B2bEnquiry model (generated Prisma client). */
export interface B2bEnquiry {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string | null;
  moq: number;
  message: string;
  artworkUrl: string | null;
  status: B2bEnquiryStatus;
  createdAt: string;
  updatedAt: string;
}
