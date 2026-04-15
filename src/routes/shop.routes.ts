import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { ShopService } from '../services/ShopService.js';
import { ShopRepository } from '../repositories/ShopRepository.js';
import { EventJournalRepository } from '../repositories/EventJournalRepository.js';
import { EventJournalService } from '../services/EventJournalService.js';
import { requireRole } from '../middleware/authGuard.js';
import { Shop } from '../types/index.js';

export const shopRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
    const shopRepo = new ShopRepository();
    const eventJournalRepo = new EventJournalRepository();
    const eventJournalService = new EventJournalService(eventJournalRepo);
    const shopService = new ShopService(shopRepo, eventJournalService);

    // Enforce Admin/Manager role guard for shop modifications
    fastify.addHook('preHandler', requireRole(['OWNER', 'ADMIN', 'MANAGER']));

    fastify.get('/shops', async (request, reply) => {
        const tenantId = request.tenantContext?.tenant_id;
        if (!tenantId) return reply.code(401).send({ error: 'Unauthorized' });

        try {
            const shops = await shopService.listShops(tenantId);
            return { data: shops };
        } catch (error: any) {
            return reply.code(500).send({ error: error.message });
        }
    });

    fastify.get('/shops/:id', async (request, reply) => {
        const tenantId = request.tenantContext?.tenant_id;
        if (!tenantId) return reply.code(401).send({ error: 'Unauthorized' });
        const { id } = request.params as { id: string };

        try {
            const shop = await shopService.getShop(tenantId, id);
            if (!shop) return reply.code(404).send({ error: 'Shop not found' });
            return shop;
        } catch (error: any) {
            return reply.code(500).send({ error: error.message });
        }
    });

    // Combined route for both /shops/:id and /shops/:shop_id logic
    // Fastify treats :id and :shop_id as the same template, so we use :id
    fastify.patch('/shops/:id', async (request, reply) => {
        const tenantId = request.tenantContext?.tenant_id;
        const userId = request.tenantContext?.user_id;
        if (!tenantId || !userId) return reply.code(401).send({ error: 'Unauthorized' });
        const { id } = request.params as { id: string };

        try {
            const body = request.body as any;
            const updates: Partial<Shop> = {
                name: body.shopName || body.name || body.shop_name,
                address: body.address,
                phone: body.contactNumber || body.phone,
                geo_lat: body.geo_lat !== undefined ? Number(body.geo_lat) : undefined,
                geo_lng: body.geo_lng !== undefined ? Number(body.geo_lng) : undefined,
                cadence: body.cadence
            };

            // Remove undefined fields
            Object.keys(updates).forEach(key => {
                if ((updates as any)[key] === undefined) {
                    delete (updates as any)[key];
                }
            });

            const updated = await shopService.updateShop(tenantId, id, updates, userId);
            return updated;
        } catch (error: any) {
            return reply.code(400).send({ error: error.message });
        }
    });

    fastify.delete('/shops/:id', async (request, reply) => {
        const tenantId = request.tenantContext?.tenant_id;
        const userId = request.tenantContext?.user_id;
        if (!tenantId || !userId) return reply.code(401).send({ error: 'Unauthorized' });
        const { id } = request.params as { id: string };

        try {
            await shopService.deleteShop(tenantId, id, userId);
            return reply.code(204).send();
        } catch (error: any) {
            return reply.code(500).send({ error: error.message });
        }
    });

    fastify.post('/shops', async (request, reply) => {
        const tenantId = request.tenantContext?.tenant_id;
        if (!tenantId) return reply.code(401).send({ error: 'Unauthorized' });

        try {
            const body = request.body as any;
            const shop = await shopRepo.create({
                tenant_id: tenantId as string,
                name: String(body.shopName || body.shop_name || body.name),
                address: String(body.address || ''),
                phone: body.contactNumber || body.phone,
                geo_lat: body.geo_lat ? Number(body.geo_lat) : 0,
                geo_lng: body.geo_lng ? Number(body.geo_lng) : 0,
                cadence: body.cadence || 'daily',
                registry_initialized: true
            });
            return reply.code(201).send(shop);
        } catch (error: any) {
            return reply.code(400).send({ error: error.message });
        }
    });
};
