import { useRef, useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PACK, PACK_FEATURES, PACK_ID, PACK_PRICE, REFUND } from "@/lib/packs";

interface PricingDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSelectPack: (packId: string) => Promise<void>;
    /** Why the dialog opened, when the server refused a request. */
    reason?: string | null;
    /** Offers the user's own key as the second choice. Runs once the dialog has closed. */
    onUseOwnKey?: (() => void) | undefined;
}

export function PricingDialog({ open, onOpenChange, onSelectPack, reason, onUseOwnKey }: PricingDialogProps) {
    const choseOwnKey = useRef(false);
    const [loading, setLoading] = useState(false);

    const handleBuy = async () => {
        setLoading(true);
        await onSelectPack(PACK_ID);
        setLoading(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className="max-w-md"
                onCloseAutoFocus={(event) => {
                    if (!choseOwnKey.current) return;
                    choseOwnKey.current = false;
                    event.preventDefault(); // focus goes to the key field instead
                    onUseOwnKey?.();
                }}
            >
                {reason && <p role="alert" className="mr-6 text-sm text-slate-700">{reason}</p>}
                <DialogTitle>{PACK.generations} job applications for {PACK_PRICE}</DialogTitle>
                <DialogDescription>Pay once. No subscription, and they don&apos;t expire.</DialogDescription>
                <ul className="space-y-3 my-2">
                    {PACK_FEATURES.map((feature) => (
                        <li key={feature} className="flex items-center text-sm text-slate-700">
                            <Check className="w-4 h-4 text-blue-600 mr-2 shrink-0" />
                            <span>{feature}</span>
                        </li>
                    ))}
                </ul>
                <Button onClick={handleBuy} disabled={loading} className="w-full font-bold">
                    {loading ? 'Processing...' : `Buy for ${PACK_PRICE}`}
                </Button>
                <p className="text-xs text-slate-500">
                    Full refund within {REFUND.days} days if you&apos;ve used fewer than {REFUND.fewerThan}. By buying, you agree to the{' '}
                    <Link href="/terms" target="_blank" className="underline">terms</Link>.
                </p>
                {onUseOwnKey && (
                    <Button
                        variant="outline"
                        disabled={loading}
                        onClick={() => {
                            choseOwnKey.current = true;
                            onOpenChange(false);
                        }}
                        className="w-full"
                    >
                        Use your own API key instead
                    </Button>
                )}
            </DialogContent>
        </Dialog>
    );
}
