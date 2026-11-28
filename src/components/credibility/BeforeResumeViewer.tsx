import { FC, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { AlertCircle } from 'lucide-react';

interface Change {
    original: string;
    new: string;
    reason: string;
}

interface BeforeResumeViewerProps {
    originalText: string;
    changes: Change[];
    className?: string;
}

export const BeforeResumeViewer: FC<BeforeResumeViewerProps> = ({ originalText, changes, className }) => {
    const [activeFilter, setActiveFilter] = useState<string>('All');

    // Heuristic categorization
    const categorizedChanges = useMemo(() => {
        return changes.map(c => {
            let category = 'Weak Impact';
            const r = c.reason.toLowerCase();
            if (r.includes('scope') || r.includes('specific')) category = 'Unclear Scope';
            if (r.includes('keyword') || r.includes('missing')) category = 'Missing Keywords';
            if (r.includes('format') || r.includes('structure')) category = 'Formatting';
            return { ...c, category };
        });
    }, [changes]);

    const filters = ['All', 'Missing Keywords', 'Weak Impact', 'Unclear Scope', 'Formatting'];

    const filteredChanges = useMemo(() => {
        if (activeFilter === 'All') return categorizedChanges;
        return categorizedChanges.filter(c => c.category === activeFilter);
    }, [categorizedChanges, activeFilter]);

    // Highlighter logic
    const content = useMemo(() => {
        if (!originalText) return <p className="text-slate-400 italic">No original text available.</p>;

        if (!filteredChanges || filteredChanges.length === 0) {
            return <div className="whitespace-pre-wrap font-mono text-sm opacity-50">{originalText}</div>;
        }

        // Sort changes by length descending
        const sortedChanges = [...filteredChanges].sort((a, b) => b.original.length - a.original.length);

        // Map matches
        const matchMap = new Map<string, any>();
        sortedChanges.forEach(c => matchMap.set(c.original, c));

        // Use lines for basic rendering
        return (
            <div className="whitespace-pre-wrap font-mono text-xs md:text-sm leading-relaxed text-slate-600">
                {originalText.split('\n').map((line, i) => (
                    <div key={i} className="min-h-[1em]">
                        {processLine(line, sortedChanges, matchMap)}
                    </div>
                ))}
            </div>
        );
    }, [originalText, filteredChanges]);

    return (
        <div className={cn("bg-white border border-slate-200 rounded-lg flex flex-col h-full overflow-hidden", className)}>
            <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/50 sticky top-0 z-10 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase text-slate-400">Original Resume</h3>
                    <span className="text-[10px] text-slate-400">{filteredChanges.length} issues shown</span>
                </div>
                {/* Filter Chips */}
                <div className="flex flex-wrap gap-1.5">
                    {filters.map(f => (
                        <button
                            key={f}
                            onClick={() => setActiveFilter(f)}
                            className={cn(
                                "px-2 py-0.5 text-[10px] uppercase font-bold rounded-full border transition-all",
                                activeFilter === f
                                    ? "bg-slate-800 text-white border-slate-800"
                                    : "bg-white text-slate-500 border-slate-200 hover:border-slate-300"
                            )}
                        >
                            {f}
                        </button>
                    ))}
                </div>
            </div>
            <div className="flex-1 overflow-y-auto p-6 relative">
                {content}
            </div>
        </div>
    );
};

const processLine = (line: string, changes: Change[], map: Map<string, Change>): React.ReactNode => {
    if (!line) return null;

    // Find matches in this line
    // We greedily match the longest phrases
    for (const change of changes) {
        const idx = line.indexOf(change.original);
        if (idx !== -1) {
            const before = line.slice(0, idx);
            const match = line.slice(idx, idx + change.original.length);
            const after = line.slice(idx + change.original.length);

            return (
                <>
                    {processLine(before, changes, map)}
                    <Highlight change={change}>{match}</Highlight>
                    {processLine(after, changes, map)}
                </>
            );
        }
    }
    return <span>{line}</span>;
}

const Highlight = ({ change, children }: { change: Change; children: React.ReactNode }) => (
    <span className="group relative inline-block cursor-help border-b-2 border-red-300 bg-red-50 hover:bg-red-100 transition-colors">
        <span className="text-slate-800 font-medium">{children}</span>

        {/* Tooltip */}
        <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-3 
                     bg-slate-900 text-white text-xs rounded-lg shadow-xl opacity-0 group-hover:opacity-100 
                     transition-opacity z-50 flex flex-col gap-2">
            <span className="font-bold flex items-center text-red-300">
                <AlertCircle className="w-3 h-3 mr-1" />
                Weak Phrase
            </span>
            <span>{change.reason}</span>
            <span className="block pt-2 border-t border-slate-700 text-emerald-300 font-semibold">
                Better: &quot;{change.new}&quot;
            </span>
            {/* Arrow */}
            <span className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-slate-900" />
        </span>
    </span>
);
