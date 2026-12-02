export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile extends User {
  // Extended profile fields
  phoneNumber?: string;
  address?: string;
  isVerified: boolean;
  rating?: number;
  totalBids?: number;
  wonAuctions?: number;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number; // seconds
  tokenType: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
}

export interface AuthResponse {
  user: User;
  tokens: AuthTokens;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface UpdateProfileRequest {
  name?: string;
  phoneNumber?: string;
  address?: string;
  avatarUrl?: string;
}

// User roles (matching backend)
export enum UserRole {
  User = 'User',
  Admin = 'Admin',
  Seller = 'Seller'
}

export interface JwtPayload {
  sub: string;        // user id
  email: string;
  name: string;
  roles: UserRole[];
  iat: number;
  exp: number;
}