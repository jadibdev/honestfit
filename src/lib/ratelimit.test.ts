import { describe, it, expect, vi } from 'vitest';
import { Ratelimit } from '@upstash/ratelimit';

// Mock the external dependency to check constructor arguments
vi.mock('@upstash/ratelimit', () => {
    const RatelimitMock = vi.fn();
    RatelimitMock.prototype.limit = vi.fn();
    // Mock the static method
    (RatelimitMock as any).slidingWindow = vi.fn().mockReturnValue('mock-algorithm');
    return { Ratelimit: RatelimitMock };
});

describe('Rate Limit Configuration', () => {
    it('should be configured with 5 requests per 10 minutes', async () => {
        // We import the file to trigger the code execution
        await import('./ratelimit');

        // precise verification of the configuration
        expect(Ratelimit.slidingWindow).toHaveBeenCalledWith(5, '10 m');
    });
});
