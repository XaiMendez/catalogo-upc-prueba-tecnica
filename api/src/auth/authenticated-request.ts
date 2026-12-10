import type { Request } from 'express';
import type { VerifiedToken } from './jwt';

export type AuthenticatedRequest = Request & { user?: VerifiedToken };
