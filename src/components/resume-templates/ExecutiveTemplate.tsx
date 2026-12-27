import { ResumeContent } from '@/lib/types';
import { formatDateRange, safeSectionTitle } from '@/lib/templates';
import { Mail, MapPin, Phone } from 'lucide-react';

export const ExecutiveTemplate = ({ data }: { data: ResumeContent }) => {
    const { profile, experience, education, skills, projects, additionalSections } = data;

    return (
        <div className="p-10 bg-white text-slate-800 font-serif min-h-[800px]">
            {/* Centered Header */}
            <header className="text-center mb-8 border-b-2 border-emerald-800 pb-8">
                <h1 className="text-4xl font-serif font-bold text-emerald-950 mb-3 tracking-wide">{profile.firstName} {profile.lastName}</h1>
                <div className="flex justify-center flex-wrap gap-6 text-sm text-slate-600 font-sans">
                    {profile.location && <div className="flex items-center"><MapPin className="w-3 h-3 mr-1.5 text-emerald-700" />{profile.location}</div>}
                    {profile.email && <div className="flex items-center"><Mail className="w-3 h-3 mr-1.5 text-emerald-700" />{profile.email}</div>}
                    {profile.phone && <div className="flex items-center"><Phone className="w-3 h-3 mr-1.5 text-emerald-700" />{profile.phone}</div>}
                </div>
            </header>

            {/* Summary */}
            <section className="mb-8">
                <div className="flex items-center mb-3">
                    <h2 className="text-lg font-bold text-emerald-900 uppercase tracking-widest border-b border-emerald-100 flex-1 pb-1">Executive Profile</h2>
                </div>
                <p className="text-sm leading-relaxed text-slate-700 font-sans">{profile.summary}</p>
            </section>

            {/* Experience */}
            {experience && experience.length > 0 && (
                <section className="mb-8">
                    <div className="flex items-center mb-4">
                        <h2 className="text-lg font-bold text-emerald-900 uppercase tracking-widest border-b border-emerald-100 flex-1 pb-1">{safeSectionTitle(data.sectionTitles?.experience, 'Professional Experience')}</h2>
                    </div>
                    <div className="space-y-8">
                        {experience.map((job: any, i) => (
                            <div key={i}>
                                <div className="flex justify-between items-end mb-2">
                                    <h3 className="font-bold text-xl text-slate-900">{job.role || job.position || 'Role Title Missing'}</h3>
                                    <span className="text-sm text-slate-500 font-sans italic">{formatDateRange(job.startDate, job.endDate)}</span>
                                </div>
                                <div className="text-emerald-800 font-semibold mb-3 font-sans">
                                    {job.location ? `${job.company}, ${job.location}` : job.company}
                                </div>
                                <ul className="list-disc list-outside ml-5 space-y-2">
                                    {(job.bullets || job.highlights || []).map((bullet: string, j: number) => (
                                        <li key={j} className="text-sm text-slate-700 font-sans pl-1">{bullet}</li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {/* Projects */}
            {projects && projects.length > 0 && (
                <section className="mb-8">
                    <div className="flex items-center mb-4">
                        <h2 className="text-lg font-bold text-emerald-900 uppercase tracking-widest border-b border-emerald-100 flex-1 pb-1">{safeSectionTitle(data.sectionTitles?.projects, 'Projects')}</h2>
                    </div>
                    <div className="space-y-6">
                        {projects.map((proj, i) => (
                            <div key={i}>
                                <div className="flex justify-between items-end mb-1">
                                    <h3 className="font-bold text-lg text-slate-900">{proj.name}</h3>
                                    {proj.url && <span className="text-xs text-slate-500 font-sans italic">{proj.url}</span>}
                                </div>
                                {proj.description && <p className="text-emerald-800 font-semibold text-sm mb-2 font-sans">{proj.description}</p>}
                                {proj.bullets && proj.bullets.length > 0 && (
                                    <ul className="list-disc list-outside ml-5 space-y-1.5">
                                        {proj.bullets.map((bullet, j) => (
                                            <li key={j} className="text-sm text-slate-700 font-sans pl-1">{bullet}</li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {/* Additional Sections */}
            {additionalSections && additionalSections.length > 0 && additionalSections.map((section, idx) => (
                <section key={idx} className="mb-8">
                    <div className="flex items-baseline justify-between mb-3 border-b border-emerald-100 pb-1">
                        <h2 className="text-lg font-bold text-emerald-900 uppercase tracking-widest">{safeSectionTitle(section.title, 'Additional Details')}</h2>
                        {section.subtitle && <span className="text-xs text-slate-500 font-sans italic">{section.subtitle}</span>}
                    </div>
                    {section.note && <p className="text-sm text-slate-700 font-sans mb-3">{section.note}</p>}
                    <div className="space-y-5">
                        {section.items.map((item, i) => (
                            <div key={i}>
                                <div className="flex justify-between items-end mb-1">
                                    <h3 className="font-bold text-lg text-slate-900">{item.heading}</h3>
                                    {(item.meta || item.url) && (
                                        <span className="text-xs text-slate-500 font-sans italic">{[item.meta, item.url].filter(Boolean).join(' · ')}</span>
                                    )}
                                </div>
                                {item.text && <p className="text-slate-700 text-sm leading-relaxed mb-1.5 font-sans">{item.text}</p>}
                                {item.bullets && item.bullets.length > 0 && (
                                    <ul className="list-disc list-outside ml-5 space-y-1.5">
                                        {item.bullets.map((bullet, j) => (
                                            <li key={j} className="text-sm text-slate-700 font-sans pl-1">{bullet}</li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        ))}
                    </div>
                </section>
            ))}

            {/* Skills & Education Row */}
            <div className={`grid gap-12 ${education && education.length > 0 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {education && education.length > 0 && (
                    <section>
                        <div className="flex items-center mb-4">
                            <h2 className="text-lg font-bold text-emerald-900 uppercase tracking-widest border-b border-emerald-100 flex-1 pb-1">{safeSectionTitle(data.sectionTitles?.education, 'Education')}</h2>
                        </div>
                        <div className="space-y-4">
                            {education.map((edu, i) => (
                                <div key={i}>
                                    <h3 className="font-bold text-slate-900">{edu.institution}</h3>
                                    <p className="text-sm text-emerald-800 italic">{edu.degree}</p>
                                    <p className="text-xs text-slate-500 mt-1 font-sans">{formatDateRange(edu.startDate, edu.endDate)}</p>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                <section>
                    <div className="flex items-center mb-4">
                        <h2 className="text-lg font-bold text-emerald-900 uppercase tracking-widest border-b border-emerald-100 flex-1 pb-1">Core Competencies</h2>
                    </div>
                    <div className="flex flex-wrap gap-2 font-sans">
                        {(skills || []).map((skill, i) => (
                            <span key={i} className="text-sm text-slate-700 border-b border-slate-200 pb-0.5">
                                {skill}
                            </span>
                        ))}
                    </div>
                </section>
            </div>
        </div>
    );
};
