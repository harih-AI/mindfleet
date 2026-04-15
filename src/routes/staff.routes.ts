import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { StaffService } from '../services/StaffService.js';
import { StaffRepository } from '../repositories/StaffRepository.js';
import { EventJournalRepository } from '../repositories/EventJournalRepository.js';
import { EventJournalService } from '../services/EventJournalService.js';
import { requireRole } from '../middleware/authGuard.js';
import { z } from 'zod';

const postStaffSchema = z.object({
    user_id: z.string().uuid().optional(),
    staff_code: z.string().min(2).max(20),
    full_name: z.string().min(1),
    phone: z.string().optional(),
    status: z.enum(['ACTIVE', 'INACTIVE']).default('ACTIVE')
});

export const staffRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
    const staffRepo = new StaffRepository();
    const eventJournalRepo = new EventJournalRepository();
    const eventJournalService = new EventJournalService(eventJournalRepo);
    const staffService = new StaffService(staffRepo, eventJournalService);

    // Apply Admin/Manager role guard
    fastify.addHook('preHandler', requireRole(['OWNER', 'ADMIN', 'MANAGER']));
 
    fastify.get('/staff', async (request, reply) => {
        const tenantId = request.tenantContext?.tenant_id;
        if (!tenantId) return reply.code(401).send({ error: 'Unauthorized' });

        try {
            const staffList = await staffService.listStaff(tenantId);
            return { data: staffList };
        } catch (error: any) {
            return reply.code(500).send({ error: error.message });
        }
    });

    // Alias for frontend compatibility
    fastify.get('/staff-members', async (request, reply) => {
        const tenantId = request.tenantContext?.tenant_id;
        if (!tenantId) return reply.code(401).send({ error: 'Unauthorized' });

        try {
            const staffList = await staffService.listStaff(tenantId);
            return { data: staffList };
        } catch (error: any) {
            return reply.code(500).send({ error: error.message });
        }
    });

    fastify.get('/staff/:id', async (request, reply) => {
        const tenantId = request.tenantContext?.tenant_id;
        if (!tenantId) return reply.code(401).send({ error: 'Unauthorized' });

        const { id } = request.params as { id: string };
        try {
            const profile = await staffService.getProfile(tenantId, id);
            return profile;
        } catch (error: any) {
            return reply.code(404).send({ error: error.message });
        }
    });

    fastify.post('/staff', async (request, reply) => {
        const tenantId = request.tenantContext?.tenant_id;
        if (!tenantId) return reply.code(401).send({ error: 'Unauthorized' });

        try {
            const body = postStaffSchema.parse(request.body);
            const profile = await staffService.createProfile(tenantId, body);
            return reply.code(201).send(profile);
        } catch (error: any) {
            return reply.code(400).send({ error: error.message });
        }
    });

    // FIX-8: Shared patch handler — avoids fastify.inject() anti-pattern for PUT alias
    const handlePatch = async (request: any, reply: any) => {
        const tenantId = request.tenantContext?.tenant_id;
        if (!tenantId) return reply.code(401).send({ error: 'Unauthorized' });

        const { id } = request.params as { id: string };
        try {
            const body = request.body as any;
            
            // Map frontend fields (e.g., 'name', 'contact') to canonical DB schema
            const profileData: any = {};
            if (body.full_name || body.name) profileData.full_name = body.full_name || body.name;
            if (body.phone || body.contact) profileData.phone = body.phone || body.contact;
            if (body.staff_code || body.staffCode) profileData.staff_code = body.staff_code || body.staffCode;
            if (body.status) profileData.status = body.status;

            // Log ignored legacy or UI-only fields for audit/stability
            const ignored = ['vehicle_identifier', 'area_protocol', 'role', 'max_stops', 'daily_stop_capacity'];
            ignored.forEach(f => {
                if (body[f]) request.log.info({ field: f, value: body[f] }, 'Ignoring UI-only staff field');
            });

            if (Object.keys(profileData).length === 0 && Object.keys(body).length > 0) {
                // If we got a body but no fields match our schema, return the current profile
                const current = await staffService.getProfile(tenantId, id);
                return current;
            }

            const profile = await staffService.updateProfile(tenantId, id, profileData);
            return profile;
        } catch (error: any) {
            return reply.code(400).send({ error: error.message });
        }
    };

    fastify.patch('/staff/:id', handlePatch);

    // PUT alias calls the same handler directly — no internal inject overhead
    fastify.put('/staff/:id', handlePatch);

    fastify.delete('/staff/:id', async (request, reply) => {
        const tenantId = request.tenantContext?.tenant_id;
        if (!tenantId) return reply.code(401).send({ error: 'Unauthorized' });

        const { id } = request.params as { id: string };
        try {
            await staffService.deleteProfile(tenantId, id);
            return reply.code(204).send();
        } catch (error: any) {
            return reply.code(400).send({ error: error.message });
        }
    });
};
