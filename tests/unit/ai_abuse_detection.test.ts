import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AIAbuseDetectionService } from '../../src/services/ai_abuse_detection_service';
import { supabase } from '../../src/lib/supabase';
import { EventType } from '../../src/constants/events';

vi.mock('../../src/lib/supabase', () => ({
    supabase: {
        from: vi.fn()
    }
}));

describe('AIAbuseDetectionService', () => {
    const mockEventJournal = {
        logEvent: vi.fn().mockResolvedValue({})
    };
    
    let service: AIAbuseDetectionService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new AIAbuseDetectionService(mockEventJournal as any);
    });

    it('should allow requests within limits', async () => {
        const mockSupabase = supabase as any;
        mockSupabase.from.mockReturnValue({
            select: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                    eq: vi.fn().mockReturnValue({
                        gte: vi.fn().mockResolvedValue({ count: 5, error: null })
                    })
                })
            })
        });

        const result = await service.checkAbuse('t1', 'u1');
        expect(result.isAbusive).toBe(false);
    });

    it('should block requests exceeding minute limit', async () => {
        const mockSupabase = supabase as any;
        // Mock first call (minute) to return high count
        mockSupabase.from.mockReturnValueOnce({
            select: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                    eq: vi.fn().mockReturnValue({
                        gte: vi.fn().mockResolvedValue({ count: 35, error: null })
                    })
                })
            })
        });

        const result = await service.checkAbuse('t1', 'u1');
        
        expect(result.isAbusive).toBe(true);
        expect(result.reason).toContain('too many requests per minute');
        expect(mockEventJournal.logEvent).toHaveBeenCalledWith(expect.objectContaining({
            event_type: EventType.AIAbuseDetected,
            metadata: expect.objectContaining({ reason: 'minute_limit_exceeded' })
        }));
    });

    it('should block requests exceeding hour limit', async () => {
        const mockSupabase = supabase as any;
        // Mock first call (minute) to return low count, second call (hour) to return high count
        mockSupabase.from.mockReturnValueOnce({
            select: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                    eq: vi.fn().mockReturnValue({
                        gte: vi.fn().mockResolvedValue({ count: 5, error: null })
                    })
                })
            })
        }).mockReturnValueOnce({
            select: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                    eq: vi.fn().mockReturnValue({
                        gte: vi.fn().mockResolvedValue({ count: 550, error: null })
                    })
                })
            })
        });

        const result = await service.checkAbuse('t1', 'u1');
        
        expect(result.isAbusive).toBe(true);
        expect(result.reason).toContain('too many requests per hour');
        expect(mockEventJournal.logEvent).toHaveBeenCalledWith(expect.objectContaining({
            metadata: expect.objectContaining({ reason: 'hour_limit_exceeded' })
        }));
    });
});
