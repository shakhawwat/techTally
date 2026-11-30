/**
 * @techytally/contracts - Authentication & User Identity Contracts
 */

export interface UserPublic {
  id: string; // publicId (usr_...)
  fullName: string;
  email: string;
  phone?: string;
  preferredLanguage: 'bn' | 'en';
  status: 'active' | 'suspended' | 'pending';
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  preferredLanguage?: 'bn' | 'en';
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RefreshTokenRequest {
  refreshToken?: string;
}

export interface AuthTokensResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number; // seconds
  refreshToken?: string; // provided for non-cookie mobile clients
  user: UserPublic;
}

export interface RefreshResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  refreshToken?: string;
}

export interface AccessTokenPayload {
  sub: string; // user publicId
  email: string;
  preferredLanguage: 'bn' | 'en';
  type: 'access';
  jti: string;
  iss: string;
  aud: string;
  iat: number;
  exp: number;
}
