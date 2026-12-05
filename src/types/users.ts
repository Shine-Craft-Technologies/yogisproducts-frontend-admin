import type { UserRole } from "@/store/auth";

export type { UserRole };

/** Mirrors backend/libs/contracts/src/identity/patterns.ts's UserProfileDto. */
export interface UserProfileDto {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: UserRole;
  b2bCompanyName: string | null;
  b2bGstin: string | null;
  b2bApproved: boolean;
  twoFactorEnabled: boolean;
  createdAt: string;
}

/** Mirrors backend/libs/contracts/src/identity/patterns.ts's AdminListUsersDto query params. */
export interface AdminListUsersQuery {
  page?: number;
  pageSize?: number;
  role?: UserRole;
  q?: string;
  b2bApproved?: boolean;
}

export const USER_ROLE_VALUES: UserRole[] = ["customer", "admin", "staff", "b2b"];
