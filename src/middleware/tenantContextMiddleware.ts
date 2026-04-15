import { FastifyRequest, FastifyReply } from 'fastify';
import jwt from 'jsonwebtoken';
import { supabase } from '../lib/supabase';
import { MembershipRepository } from '../repositories/MembershipRepository';
import { TenantRepository } from '../repositories/TenantRepository';
import { TenantContext, JwtPayload } from '../types';

import { AUTH_CONFIG } from '../constants/auth.constants';

const JWT_SECRET = AUTH_CONFIG.JWT_SECRET;


declare module 'fastify' {
    interface FastifyRequest {
        tenantContext?: TenantContext;
    }
}

export function createTenantContextMiddleware(
    membershipRepo: MembershipRepository,
    tenantRepo: TenantRepository
) {
    return async function tenantContextMiddleware(request: FastifyRequest, reply: FastifyReply) {
        // 1. Identify public routes
        // 2. Identify Public Routes (Including those with /api prefix)
        const url = request.url.toLowerCase();
        const isPublicRoute = url === '/' ||
                               url.includes('/health') || 
                               url.includes('/auth') || 
                               url.includes('/login') || 
                               url.includes('/signup') ||
                               url.includes('/register') ||
                               url.includes('/onboarding/state') ||
                               url.includes('/public') ||
                               url.includes('/me') ||
                               url.includes('/identity');

        // 2. Extract JWT Token (if present)
        const authHeader = request.headers.authorization;
        const tokenPayload = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

        // 3. Early termination if no token and it's a public route
        if (!tokenPayload && isPublicRoute) {
            return; // No-op, allow public access without context
        }

        // 4. If no token and it's NOT a public route, block it
        if (!tokenPayload && !isPublicRoute) {
            console.warn(`[TenantContextMiddleware] Blocked request to non-public route: ${request.method} ${url}`);
            return reply.code(401).send({ error: 'Unauthorized', message: 'Missing or invalid token' });
        }

        try {
            // 5. Verify and Extract JWT
            const token = tokenPayload!;
            const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;

            // 6. Extract Tenant Header (Mandatory for protected routes)
            const tenantIdHeader = request.headers['x-tenant-id'] as string;
            
            // For public routes, if header is missing, we try to use the user's primary tenant
            if (!tenantIdHeader && !isPublicRoute) {
                return reply.code(400).send({ error: 'Bad Request', message: 'X-Tenant-ID header is required' });
            }

            // 7. Verify Membership
            const memberships = await membershipRepo.findByUserId(decoded.user_id);
            // If header is missing for a public route, use the first membership as context
            const effectiveTenantId = tenantIdHeader || (memberships.length > 0 ? memberships[0].tenant_id : null);
            
            const membership = memberships.find(m => m.tenant_id === effectiveTenantId);

            if (!membership && !isPublicRoute) {
                return reply.code(403).send({ error: 'Forbidden', message: 'User is not a member of this tenant' });
            }

            if (membership) {
                // 8. Tenant Status Check (Simplified for public)
                const isLifecycleRoute = request.url.endsWith('/activate') || 
                                        request.url.endsWith('/suspend') || 
                                        request.url.endsWith('/archive');
                
                if (!isLifecycleRoute && !isPublicRoute) {
                    const tenant = await tenantRepo.findById(membership.tenant_id);
                    if (!tenant) return reply.code(404).send({ error: 'Not Found', message: 'Tenant not found' });
                    
                    if (tenant.status === 'ARCHIVED') {
                        return reply.code(403).send({ error: 'Tenant Archived', message: 'Access is permanently disabled.' });
                    }
                    if (tenant.status === 'SUSPENDED' && !['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
                        return reply.code(403).send({ error: 'Tenant Suspended', message: 'Write operations are disabled.' });
                    }
                }

                // 9. DB Session Injection (If context is complete)
                await supabase.rpc('set_session_context', {
                    u_id: decoded.user_id,
                    t_id: membership.tenant_id,
                    u_role: membership.role
                });

                // 10. Attach context to request
                request.tenantContext = {
                    user_id: decoded.user_id,
                    tenant_id: membership.tenant_id,
                    role: membership.role as TenantContext['role'],
                    email: decoded.email
                };
            }

        } catch (error: any) {
            // If token is invalid and route is public, we just proceed without context
            if (isPublicRoute && (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError')) {
                return;
            }

            if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
                return reply.code(401).send({ error: 'Unauthorized', message: 'Invalid or expired token' });
            }
            return reply.code(500).send({ error: 'Internal Server Error', message: error.message });
        }
    };
}

// Default export for app.ts wiring
export const tenantContextMiddleware = createTenantContextMiddleware(
    new MembershipRepository(),
    new TenantRepository()
);
