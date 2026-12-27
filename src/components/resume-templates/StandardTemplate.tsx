import { ResumeContent } from '@/lib/types';
import { formatDateRange, safeSectionTitle } from '@/lib/templates';
import { Mail, MapPin, Phone, Linkedin, Globe } from 'lucide-react';

export const StandardTemplate = ({ data }: { data: ResumeContent }) => {
    const { profile, experience, education, skills, projects, additionalSections } = data;

    return (
        <div className="p-8 bg-white text-slate-900 font-sans min-h-[800px]">
            {/* Header */}
            <header className="border-b-2 border-slate-900 pb-6 mb-6">
                <h1 className="text-4xl font-bold uppercase tracking-tight mb-2">{profile.firstName} {profile.lastName}</h1>
                <div className="flex flex-wrap gap-4 text-sm text-slate-600">
                    {profile.location && <div className="flex items-center"><MapPin className="w-3 h-3 mr-1" />{profile.location}</div>}
                    {profile.email && <div className="flex items-center"><Mail className="w-3 h-3 mr-1" />{profile.email}</div>}
                    {profile.phone && <div className="flex items-center"><Phone className="w-3 h-3 mr-1" />{profile.phone}</div>}
                    {profile.linkedin && <div className="flex items-center"><Linkedin className="w-3 h-3 mr-1" />{profile.linkedin}</div>}
                </div>
            </header>

            {/* Summary */}
            <section className="mb-6">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-2">Professional Summary</h2>
                <p className="text-sm leading-relaxed text-slate-700">{profile.summary}</p>
            </section>

            {/* Experience */}
            {experience && experience.length > 0 && (
                <section className="mb-6">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4">{safeSectionTitle(data.sectionTitles?.experience, 'Experience')}</h2>
                    <div className="space-y-6">
                        {experience.map((job: any, i) => (
                            <div key={i}>
                                <div className="flex justify-between items-baseline mb-1">
                                    <h3 className="font-bold text-lg">{job.role || job.position || 'Role Title Missing'}</h3>
                                    <span className="text-sm text-slate-500 font-medium whitespace-nowrap">{formatDateRange(job.startDate, job.endDate)}</span>
                                </div>
                                <div className="flex justify-between items-center mb-2">
                                    <span className="text-slate-700 font-semibold">{job.company}</span>
                                    <span className="text-xs text-slate-400">{job.location}</span>
                                </div>
                                <ul className="list-disc list-outside ml-4 space-y-1">
                                    {(job.bullets || job.highlights || []).map((bullet: string, j: number) => (
                                        <li key={j} className="text-sm text-slate-600 pl-1">{bullet}</li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {/* Projects */}
            {projects && projects.length > 0 && (
                <section className="mb-6">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4">{safeSectionTitle(data.sectionTitles?.projects, 'Projects')}</h2>
                    <div className="space-y-4">
                        {projects.map((proj, i) => (
                            <div key={i}>
                                <div className="flex justify-between items-baseline mb-1">
                                    <h3 className="font-bold text-base">{proj.name}</h3>
                                    {proj.url && <span className="text-xs text-slate-500">{proj.url}</span>}
                                </div>
                                {proj.description && <p className="text-sm text-slate-700 mb-1">{proj.description}</p>}
                                {proj.bullets && proj.bullets.length > 0 && (
                                    <ul className="list-disc list-outside ml-4 space-y-1">
                                        {proj.bullets.map((bullet, j) => (
                                            <li key={j} className="text-sm text-slate-600 pl-1">{bullet}</li>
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
                <section key={idx} className="mb-6">
                    <div className="flex justify-between items-baseline mb-2">
                        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">{safeSectionTitle(section.title, 'Additional Details')}</h2>
                        {section.subtitle && <span className="text-xs text-slate-400 font-medium">{section.subtitle}</span>}
                    </div>
                    {section.note && <p className="text-sm text-slate-600 mb-3">{section.note}</p>}
                    <div className="space-y-4">
                        {section.items.map((item, i) => (
                            <div key={i}>
                                <div className="flex justify-between items-baseline mb-1">
                                    <h3 className="font-bold text-base">{item.heading}</h3>
                                    {(item.meta || item.url) && (
                                        <span className="text-xs text-slate-500">{[item.meta, item.url].filter(Boolean).join(' · ')}</span>
                                    )}
                                </div>
                                {item.text && <p className="text-sm text-slate-700 mb-1">{item.text}</p>}
                                {item.bullets && item.bullets.length > 0 && (
                                    <ul className="list-disc list-outside ml-4 space-y-1">
                                        {item.bullets.map((bullet, j) => (
                                            <li key={j} className="text-sm text-slate-600 pl-1">{bullet}</li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        ))}
                    </div>
                </section>
            ))}

            {/* Education & Skills Grid */}
            <section className={`grid gap-8 ${education && education.length > 0 ? 'grid-cols-3' : 'grid-cols-1'}`}>
                {education && education.length > 0 && (
                    <div className="col-span-2">
                        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4">{safeSectionTitle(data.sectionTitles?.education, 'Education')}</h2>
                        <div className="space-y-4">
                            {education.map((edu, i) => (
                                <div key={i}>
                                    <h3 className="font-bold">{edu.institution}</h3>
                                    <p className="text-sm text-slate-700">{edu.degree}</p>
                                    <div className="flex justify-between text-xs text-slate-400 mt-1">
                                        <span>{edu.location}</span>
                                        <span>{formatDateRange(edu.startDate, edu.endDate)}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className="col-span-1">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4">Skills</h2>
                    <div className="flex flex-wrap gap-2">
                        {(skills || []).map((skill, i) => (
                            <span key={i} className="px-2 py-1 bg-slate-100 text-slate-700 text-xs rounded-md font-medium">
                                {skill}
                            </span>
                        ))}
                    </div>
                </div>
            </section>
        </div>
    );
};
