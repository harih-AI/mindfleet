import { supabase } from '../lib/supabase';

export interface OperationalMetrics {
    dispatch_runs_today: number;
    average_route_distance: number;
    failed_dispatch_attempts: number;
    inventory_shortages: number;
    late_deliveries: number;
    vehicle_utilization: number;
    timestamp: string;
}

export class OperationalMetricsRepository {
    async getDailyMetrics(tenantId: string, date: string): Promise<OperationalMetrics> {
        // 1. Dispatch Runs Today
        const { count: dispatchCount, error: dispatchError } = await supabase
            .from('dispatch_runs')
            .select('*', { count: 'exact', head: true })
            .eq('tenant_id', tenantId)
            .eq('dispatch_date', date);

        if (dispatchError) throw new Error(`Metrics count failed: ${dispatchError.message}`);

        // 2. Average Route Distance
        const { data: routeData, error: routeError } = await supabase
            .from('dispatch_assignments')
            .select('distance_est_km')
            .eq('tenant_id', tenantId)
            .filter('dispatch_run_id', 'in', `(SELECT id FROM dispatch_runs WHERE tenant_id = '${tenantId}' AND dispatch_date = '${date}')`);

        let avgDistance = 0;
        if (routeData && routeData.length > 0) {
            const total = routeData.reduce((sum, r) => sum + (Number(r.distance_est_km) || 0), 0);
            avgDistance = total / routeData.length;
        }

        return {
            dispatch_runs_today: dispatchCount || 0,
            average_route_distance: Math.round(avgDistance),
            failed_dispatch_attempts: 0, // Placeholder
            inventory_shortages: 0, // Placeholder
            late_deliveries: 0, // Placeholder
            vehicle_utilization: 0.75, // Placeholder - normally calculated as (active vehicles / total fleet)
            timestamp: new Date().toISOString()
        };
    }
}
