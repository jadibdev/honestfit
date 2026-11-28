import { ResumeContent } from '@/lib/types';
import { StandardTemplate } from './StandardTemplate';
import { ExecutiveTemplate } from './ExecutiveTemplate';
import { ModernTemplate } from './ModernTemplate';
import { CompactTemplate } from './CompactTemplate';
import { CreativeTemplate } from './CreativeTemplate';

interface ResumeRendererProps {
    template: string; // broadened to string to accept all IDs
    content: ResumeContent;
}

export const ResumeRenderer = ({ template, content }: ResumeRendererProps) => {
    switch (template) {
        case 'executive':
            return <ExecutiveTemplate data={content} />;
        case 'modern':
            return <ModernTemplate data={content} />;
        case 'compact':
            return <CompactTemplate data={content} />;
        case 'creative':
            return <CreativeTemplate data={content} />;
        case 'standard':
        default:
            return <StandardTemplate data={content} />;
    }
};
