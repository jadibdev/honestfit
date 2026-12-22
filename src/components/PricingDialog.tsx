import { useState } from "react";
import { Check } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PACK, PACK_FEATURES, PACK_ID, PACK_PRICE } from "@/lib/packs";

interface PricingDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSelectPack: (packId: string) => Promise<void>;
}

export function PricingDialog({ open, onOpenChange, onSelectPack }: PricingDialogProps) {
    const [loading, setLoading] = useState(false);

    const handleBuy = async () => {
        setLoading(true);
        await onSelectPack(PACK_ID);
        setLoading(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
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
            </DialogContent>
        </Dialog>
    );
}
