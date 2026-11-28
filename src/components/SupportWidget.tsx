'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { MessageCircle, X, Loader2, CheckCircle2 } from 'lucide-react';

export function SupportWidget() {
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState('');

    const [formData, setFormData] = useState({
        subject: '',
        type: 'support',
        message: '',
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const res = await fetch('/api/support', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            if (!res.ok) {
                throw new Error('Failed to submit ticket');
            }

            setSuccess(true);
            setTimeout(() => {
                setOpen(false);
                setSuccess(false);
                setFormData({ subject: '', type: 'support', message: '' });
            }, 2000);
        } catch (err) {
            setError('Something went wrong. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    className="fixed bottom-4 right-4 h-14 w-14 rounded-full shadow-lg p-0 bg-slate-900 hover:bg-slate-800 transition-all hover:scale-105 z-50"
                    aria-label="Open Support"
                >
                    <MessageCircle className="h-6 w-6 text-white" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 md:w-96 p-0 mr-4 mb-2 shadow-xl border-slate-200" align="end" sideOffset={10}>
                <div className="bg-slate-900 text-white p-4 rounded-t-md flex justify-between items-center">
                    <div>
                        <h4 className="font-semibold">Help & Support</h4>
                        <p className="text-xs text-slate-300">We&apos;ll get back to you via email.</p>
                    </div>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full"
                        onClick={() => setOpen(false)}
                    >
                        <X className="h-4 w-4" />
                    </Button>
                </div>

                <div className="p-4 bg-white rounded-b-md">
                    {success ? (
                        <div className="py-8 flex flex-col items-center justify-center text-center space-y-2 animate-in fade-in zoom-in duration-300">
                            <div className="h-12 w-12 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 mb-2">
                                <CheckCircle2 className="h-6 w-6" />
                            </div>
                            <p className="font-medium text-slate-900">Message Sent!</p>
                            <p className="text-sm text-slate-500">Thanks for reaching out.</p>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="subject" className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Subject</Label>
                                <Input
                                    id="subject"
                                    placeholder="What's the issue?"
                                    required
                                    value={formData.subject}
                                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                                    className="bg-slate-50 border-slate-200 focus:bg-white transition-colors"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="type" className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Type</Label>
                                <Select
                                    value={formData.type}
                                    onValueChange={(val) => setFormData({ ...formData, type: val })}
                                >
                                    <SelectTrigger className="bg-slate-50 border-slate-200">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="support">General Support</SelectItem>
                                        <SelectItem value="bug">Report a Bug</SelectItem>
                                        <SelectItem value="feedback">Feature Request</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="message" className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Message</Label>
                                <Textarea
                                    id="message"
                                    placeholder="Describe your issue or idea..."
                                    required
                                    rows={4}
                                    value={formData.message}
                                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                                    className="bg-slate-50 border-slate-200 focus:bg-white resize-none transition-colors"
                                />
                            </div>

                            {error && <p className="text-xs text-red-500">{error}</p>}

                            <Button type="submit" className="w-full bg-slate-900 hover:bg-slate-800" disabled={loading}>
                                {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Send Message'}
                            </Button>
                        </form>
                    )}
                </div>
            </PopoverContent>
        </Popover>
    );
}
