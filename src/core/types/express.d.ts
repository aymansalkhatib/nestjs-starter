import { AuthPrincipal } from 'core/auth/auth-principal.interface';

declare global {
  namespace Express {
    interface Request {
      /** Set by the request-id middleware. */
      requestId?: string;
      /** The signed-in account, set by JwtAuthGuard. Undefined on public routes. */
      user?: AuthPrincipal;
    }
  }
}
