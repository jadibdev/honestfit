import { describe, it, expect } from 'vitest';
import { checkEntitlement } from './pricing';
import { DbProfile } from './types';
import { APP_CONFIG } from './config';

describe('Pricing Logic', () => {
    it('should deny access if no profile', () => {
        expect(checkEntitlement(null)).toEqual({ hasAccess: false, isGenerationDeduction: false, error: 'no_profile' });
    });

    it('should allow free plan if under limit', () => {
        const profile = { generation_count: 0, generations_remaining: 0 } as DbProfile;
        expect(checkEntitlement(profile)).toEqual({ hasAccess: true, isGenerationDeduction: false });
    });

    it('should deny if free limit is reached and no paid balance', () => {
        const profile = { generation_count: APP_CONFIG.LIMITS.FREE_LIMIT, generations_remaining: 0 } as DbProfile;
        expect(checkEntitlement(profile)).toEqual({ hasAccess: false, isGenerationDeduction: false, error: 'generation_balance_empty' });
    });

    it('should allow if paid generation balance exists and mark for deduction', () => {
        const profile = { generation_count: APP_CONFIG.LIMITS.FREE_LIMIT + 2, generations_remaining: 1 } as DbProfile;
        expect(checkEntitlement(profile)).toEqual({ hasAccess: true, isGenerationDeduction: true });
    });

    it('should deny if paid generation balance is 0 after free limit', () => {
        const profile = { generation_count: APP_CONFIG.LIMITS.FREE_LIMIT + 2, generations_remaining: 0 } as DbProfile;
        expect(checkEntitlement(profile)).toEqual({ hasAccess: false, isGenerationDeduction: false, error: 'generation_balance_empty' });
    });
});
