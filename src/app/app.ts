import Fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import { config } from '../config/env.js';
import { supabase } from '../lib/supabase.js';
import { healthRoute } from '../routes/health.route.js';
import { tenantRoutes } from '../routes/tenant.routes.js';
import { membershipRoutes } from '../routes/membership.routes.js';
import { staffRoutes } from '../routes/staff.routes.js';
import { identityRoutes } from '../routes/identity.routes.js';
import { authRoutes } from '../routes/auth.routes.js';
import { signupRoutes } from '../routes/signup.routes.js';
import { onboardingRoutes } from '../routes/onboarding.routes.js';
import { tenantProvisioningRoutes } from '../routes/tenantProvisioning.routes.js';
import { tenantBootstrapRoutes } from '../routes/tenantBootstrap.routes.js';
import { tenantLifecycleRoutes } from '../routes/tenantLifecycle.routes.js';
import { tenantConfigRoutes } from '../routes/tenantConfig.routes.js';
import { featureFlagRoutes } from '../routes/featureFlag.routes.js';
import { shopRoutes } from '../routes/shop.routes.js';
import { tenantContextMiddleware } from '../middleware/tenantContextMiddleware.js';
import { auditRoutes } from '../routes/audit.routes.js';
import { tenantUsageRoutes } from '../routes/tenantUsage.routes.js';
import { usageTelemetryMiddleware } from '../middleware/usageTelemetryMiddleware.js';
import { dispatchRunRoutes } from '../routes/dispatch_run.routes.js';
import { dispatchDraftRoutes } from '../routes/dispatch_draft.routes.js';
import { dispatchApprovalRoutes } from '../routes/dispatch_approval.routes.js';
import { dispatchExecutionRoutes } from '../routes/dispatch_execution.routes.js';
import { shopEligibilityRoutes } from '../routes/shop_eligibility.routes.js';
import { dispatchDemandRoutes } from '../routes/dispatch_demand.routes.js';
import { geoClusterRoutes } from '../routes/geo_cluster.routes.js';
import { staffAssignmentRoutes } from '../routes/staff_assignment.routes.js';
import { dispatchConfidenceRoutes } from '../routes/dispatch_confidence.routes.js';
import { dispatchPlanningRoutes } from '../routes/dispatch_planning.routes.js';
import { inventoryBatchRoutes } from '../routes/inventory_batch.routes.js';
import { fifoAllocationRoutes } from '../routes/fifo_allocation.routes.js';
import { stockValidatorRoutes } from '../routes/stock_validator.routes.js';
import { invoiceRoutes } from '../routes/invoice.routes.js';
import { paymentRoutes } from '../routes/payment.routes.js';
import { creditTrackingRoutes } from '../routes/credit_tracking.routes.js';
import { aiGatewayRoutes } from '../routes/ai_gateway.routes.js';
import { dispatchExplanationRoutes } from '../routes/dispatch_explanation.routes.js';
import { operationalAnomalyRoutes } from '../routes/operational_anomaly.routes.js';
import { commandInterpreterRoutes } from '../routes/command_interpreter.routes.js';
import { operationalRecommendationRoutes } from '../routes/operational_recommendation.routes.js';
import { aiCostMonitoringRoutes } from '../routes/ai_cost_monitoring.routes.js';
import { operationalSignalsRoutes } from '../routes/operational_signals.routes.js';

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({ logger: true });

  // Custom JSON parser to allow empty bodies on DELETE/POST requests without throwing FST_ERR_CTP_EMPTY_JSON_BODY
  app.addContentTypeParser('application/json', { parseAs: 'string' }, function (req, body, done) {
    try {
      const json = body === '' ? {} : JSON.parse(body as string);
      done(null, json);
    } catch (err: any) {
      err.statusCode = 400;
      done(err, undefined);
    }
  });

  // FIX-2: Restrict CORS to known frontend origins (wildcard + credentials is rejected by browsers)
  await app.register(cors, {
    origin: config.app.consoleOrigin,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-tenant-id'],
    credentials: true,
  });

  // Add Global Tenant Context & Telemetry Middleware
  app.addHook('preHandler', tenantContextMiddleware);
  app.addHook('preHandler', usageTelemetryMiddleware);

  // Root endpoint for health check and landing
  app.get('/', async () => ({
    status: 'ok',
    message: 'MindFleet Core API - Ready',
    timestamp: new Date().toISOString()
  }));

  // Analytics placeholder to prevent 404s
  app.post('/analytics/events', async (request, reply) => {
    return { status: 'logged' };
  });

  // Core routes grouped under /api prefix
  await app.register(async (api) => {
    await api.register(signupRoutes);
    await api.register(authRoutes);
    await api.register(tenantRoutes);
    await api.register(membershipRoutes);
    await api.register(staffRoutes);
    await api.register(identityRoutes);
    await api.register(onboardingRoutes);
    await api.register(tenantProvisioningRoutes);
    await api.register(tenantBootstrapRoutes);
    await api.register(tenantLifecycleRoutes);
    await api.register(tenantConfigRoutes);
    await api.register(featureFlagRoutes);
    await api.register(shopRoutes);
    await api.register(auditRoutes);
    await api.register(tenantUsageRoutes);
    await api.register(dispatchRunRoutes);
    await api.register(dispatchDraftRoutes);
    await api.register(dispatchApprovalRoutes);
    await api.register(dispatchExecutionRoutes);
    await api.register(shopEligibilityRoutes);
    await api.register(dispatchDemandRoutes);
    await api.register(geoClusterRoutes);
    await api.register(staffAssignmentRoutes);
    await api.register(dispatchConfidenceRoutes);
    await api.register(dispatchPlanningRoutes);
    await api.register(inventoryBatchRoutes);
    await api.register(fifoAllocationRoutes);
    await api.register(stockValidatorRoutes);
    await api.register(invoiceRoutes);
    await api.register(paymentRoutes);
    await api.register(creditTrackingRoutes);
    await api.register(aiGatewayRoutes);
    await api.register(dispatchExplanationRoutes);
    await api.register(operationalAnomalyRoutes);
    await api.register(commandInterpreterRoutes);
    await api.register(operationalRecommendationRoutes);
    await api.register(aiCostMonitoringRoutes);
    await api.register(operationalSignalsRoutes);
  }, { prefix: '/api' });

  await app.register(healthRoute);

  return app;
}

