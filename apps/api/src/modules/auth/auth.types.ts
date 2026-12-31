import { Request } from "express";

export interface AuthUser {
  userId: string;
  email: string;
  role?: string;
}

declare global {
  // This is how Express types are extended.
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}
