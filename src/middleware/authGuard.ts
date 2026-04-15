import { FastifyRequest, FastifyReply } from 'fastify';

/**
 * Enforces that the request has one of the required roles in its tenant context.
 */
export function requireRole(allowedRoles: string[]) {
    return async function(request: FastifyRequest, reply: FastifyReply) {
        const role = request.tenantContext?.role;

        if (!role) {
            return reply.code(401).send({ 
                error: 'Unauthorized', 
                message: 'No tenant context found for the request' 
            });
        }

        if (!allowedRoles.includes(role)) {
            return reply.code(403).send({ 
                error: 'Forbidden', 
                message: `This action requires one of the following roles: ${allowedRoles.join(', ')}` 
            });
        }
    };
}
