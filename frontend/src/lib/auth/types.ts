export interface LoginCredentials {
  username: string;
  password: string;
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface AuthContextValue {
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isValidating: boolean;
  error: string | null;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => void;
  clearError: () => void;
}

export interface LoginResponse {
  access: string;
  refresh: string;
}

export interface ApiError {
  message: string;
  status: number;
  detail?: string;
}
