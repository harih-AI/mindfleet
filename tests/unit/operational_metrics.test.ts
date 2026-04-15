import { describe, it, expect, vi, beforeEach } from 'vitest';
import { OperationalMetricsRepository } from '../../src/repositories/operational_metrics_repository';
import { supabase } from '../../src/lib/supabase';

vi.mock('../../src/lib/supabase', () => ({
    supabase: {
        from: vi.fn()
    }
}));

describe('OperationalMetricsRepository', () => {
    let repo: OperationalMetricsRepository;

    beforeEach(() => {
        vi.clearAllMocks();
        repo = new OperationalMetricsRepository();
    });

    it('should aggregate metrics from supabase including vehicle utilization', async () => {
        const mockSupabase = supabase as any;
        
        // Mock chain for dispatch_runs
        const dispatchEqMock = vi.fn().mockReturnThis();
        const dispatchFinalEqMock = vi.fn().mockResolvedValue({ count: 15, error: null });
        
        mockSupabase.from.mockImplementation((table: string) => {
            if (table === 'dispatch_runs') {
                return {
                    select: vi.fn().mockReturnValue({
                        eq: dispatchEqMock.mockReturnValue({
                            eq: dispatchFinalEqMock
                        })
                    })
                };
            }
            if (table === 'dispatch_assignments') {
                return {
                    select: vi.fn().mockReturnValue({
                        eq: vi.fn().mockReturnThis(),
                        filter: vi.fn().mockResolvedValue({ 
                            data: [
                                { distance_est_km: 100 },
                                { distance_est_km: 200 }
                            ], 
                            error: null 
                        })
                    })
                };
            }
            return {
                select: vi.fn().mockReturnThis(),
                eq: vi.fn().mockReturnThis(),
                filter: vi.fn().mockReturnThis()
            };
        });
        
        const metrics = await repo.getDailyMetrics('tenant-1', '2026-03-14');
        
        expect(metrics.dispatch_runs_today).toBe(15);
        expect(metrics.average_route_distance).toBe(150);
        expect(metrics.vehicle_utilization).toBe(0.75); // Current default placeholder
    });
});
