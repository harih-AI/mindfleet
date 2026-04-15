import { describe, it, expect } from 'vitest';
import { buildApp } from '../src/app/app';

describe('Health Route', () => {
    it('should return 200 OK', async () => {
        const app = await buildApp();
        const response = await app.inject({
            method: 'GET',
            url: '/api/health',
        });

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({ status: 'ok' });
    });
});
