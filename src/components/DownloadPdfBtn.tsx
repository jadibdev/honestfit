import React, { useState } from 'react';
import { pdf, DocumentProps } from '@react-pdf/renderer';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';

interface PdfDownloadButtonProps {
    document: React.ReactElement<DocumentProps>;
    fileName: string;
    label: string;
}

const PdfDownloadButton = ({ document, fileName, label }: PdfDownloadButtonProps) => {
    const [isGenerating, setIsGenerating] = useState(false);

    const handleDownload = async () => {
        try {
            setIsGenerating(true);
            const blob = await pdf(document).toBlob();
            const url = URL.createObjectURL(blob);
            const link = window.document.createElement('a');
            link.href = url;
            link.download = fileName;
            link.click();
            window.URL.revokeObjectURL(url);
        } catch (error) {
            console.error('PDF Generation failed:', error);
            alert(`Failed to generate PDF: ${error instanceof Error ? error.message : 'Unknown error'}`);
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <Button
            onClick={handleDownload}
            disabled={isGenerating}
            variant="outline"
            className="ml-2"
        >
            {isGenerating ? (
                <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Preparing...
                </>
            ) : (
                <>
                    <Download className="mr-2 h-4 w-4" />
                    {label}
                </>
            )}
        </Button>
    );
};

export default PdfDownloadButton;
