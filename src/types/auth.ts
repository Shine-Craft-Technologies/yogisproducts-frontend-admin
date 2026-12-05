import type { AuthUser } from "@/store/auth";

/** Mirrors backend/libs/contracts/src/identity/patterns.ts's LoginResponseDto. */
export interface LoginSuccessResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
  twoFactorRequired?: false;
}

export interface LoginPendingTwoFactorResponse {
  twoFactorRequired: true;
  tempToken: string;
}

export type LoginResponse =
  | LoginSuccessResponse
  | LoginPendingTwoFactorResponse;
