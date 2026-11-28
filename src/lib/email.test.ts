import { describe, it, expect, vi, beforeEach } from 'vitest';
import { sendWelcomeEmail, sendSupportEmail } from './email';

// Mock Resend
const { mockSend } = vi.hoisted(() => {
    return { mockSend: vi.fn() };
});

vi.mock('resend', () => {
    return {
        Resend: class {
            emails = {
                send: mockSend
            };
        }
    };
});

describe('Email Service', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        process.env.RESEND_API_KEY = 're_123_test'; // Mock Key
        process.env.EMAIL_FROM = 'Honestfit <hello@example.com>';
    });

    describe('sendWelcomeEmail', () => {
        it('should call resend with correct parameters', async () => {
            mockSend.mockResolvedValue({ data: { id: 'email_123' }, error: null });

            const result = await sendWelcomeEmail({
                email: 'test@example.com',
                firstName: 'Alice'
            });

            expect(mockSend).toHaveBeenCalledWith(expect.objectContaining({
                from: 'Honestfit <hello@example.com>',
                to: 'test@example.com',
                subject: 'Welcome to Honestfit',
                html: expect.stringContaining('Welcome to Honestfit, Alice!')
            }));

            expect(result).toEqual({ success: true, data: { id: 'email_123' } });
        });

        it('should return error if API key is missing', async () => {
            delete process.env.RESEND_API_KEY;

            const result = await sendWelcomeEmail({
                email: 'test@example.com',
                firstName: 'Bob'
            });

            expect(result).toEqual({ error: 'Email not configured' });
            expect(mockSend).not.toHaveBeenCalled();
        });
        it('should skip when EMAIL_FROM is missing', async () => {
            delete process.env.EMAIL_FROM;
            const result = await sendWelcomeEmail({ email: 'test@example.com', firstName: 'Dee' });
            expect(result).toEqual({ error: 'Email not configured' });
            expect(mockSend).not.toHaveBeenCalled();
        });

        it('should escape HTML in the first name', async () => {
            mockSend.mockResolvedValue({ data: { id: 'email_789' }, error: null });
            await sendWelcomeEmail({ email: 'test@example.com', firstName: '<img src=x>' });
            const html = mockSend.mock.calls[0]?.[0]?.html as string;
            expect(html).not.toContain('<img src=x>');
            expect(html).toContain('&lt;img src=x&gt;');
        });


        it('should handle API errors gracefully', async () => {
            mockSend.mockResolvedValue({ data: null, error: { message: 'Some API Error' } });

            const result = await sendWelcomeEmail({
                email: 'fail@example.com',
                firstName: 'Charlie'
            });

            expect(result.error).toEqual({ message: 'Some API Error' });
        });
    });

    describe('sendSupportEmail', () => {
        it('should formate support email correctly', async () => {
            mockSend.mockResolvedValue({ data: { id: 'email_456' }, error: null });

            await sendSupportEmail({
                subject: 'Cannot login',
                message: 'Help me please',
                type: 'bug',
                userEmail: 'user@example.com',
                userId: 'user_123',
                adminEmail: 'admin@example.com'
            });

            expect(mockSend).toHaveBeenCalledWith(expect.objectContaining({
                from: 'Honestfit Support <hello@example.com>',
                to: 'admin@example.com',
                replyTo: 'user@example.com',
                subject: '[BUG] Cannot login',
                text: expect.stringContaining('ID: user_123')
            }));
        });
    });
});
