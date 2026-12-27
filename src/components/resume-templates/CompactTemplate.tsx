import { ResumeContent } from '@/lib/types';
import { formatDateRange, safeSectionTitle } from '@/lib/templates';

export const CompactTemplate = ({ data }: { data: ResumeContent }) => {
    const { profile, experience, education, skills, projects, additionalSections } = data;

    return (
        <div className="p-8 bg-white text-slate-900 font-sans min-h-[800px] text-sm leading-snug">
            {/* Header */}
            <header className="border-b border-slate-300 pb-3 mb-4">
                <div className="flex justify-between items-end">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 leading-none mb-1">{profile.firstName} {profile.lastName}</h1>
                        <p className="text-slate-500 font-medium">{profile.title}</p>
                    </div>
                    <div className="text-right text-xs text-slate-600 flex gap-3">
                        <span>{profile.email}</span>
                        <span>|</span>
                        <span>{profile.phone}</span>
                        <span>|</span>
                        <span>{profile.location}</span>
                        {profile.linkedin && (
                            <>
                                <span>|</span>
                                <span>{profile.linkedin}</span>
                            </>
                        )}
                    </div>
                </div>
            </header>

            <div className="flex gap-6">
                {/* Main Column */}
                <div className="w-[65%] space-y-5">
                    {profile.summary && (
                        <section>
                            <h2 className="text-xs font-bold uppercase border-b border-slate-200 mb-2 pb-1 text-slate-700">Summary</h2>
                            <p className="text-xs text-justify text-slate-600">{profile.summary}</p>
                        </section>
                    )}

                    {experience && experience.length > 0 && (
                        <section>
                            <h2 className="text-xs font-bold uppercase border-b border-slate-200 mb-2 pb-1 text-slate-700">{safeSectionTitle(data.sectionTitles?.experience, 'Key Experience')}</h2>
                            <div className="space-y-4">
                                {experience.map((job: any, i) => (
                                    <div key={i}>
                                        <div className="flex justify-between items-baseline">
                                            <h3 className="font-bold text-sm text-slate-800">{job.role}</h3>
                                            <span className="text-xs text-slate-500">{formatDateRange(job.startDate, job.endDate)}</span>
                                        </div>
                                        <div className="text-xs text-slate-600 italic mb-1">{job.location ? `${job.company}, ${job.location}` : job.company}</div>
                                        <ul className="list-disc list-outside ml-3 space-y-0.5">
                                            {(job.bullets || []).map((bullet: string, j: number) => (
                                                <li key={j} className="text-xs text-slate-600 pl-1">{bullet}</li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}
                </div>

                {/* Sidebar Column */}
                <div className="w-[35%] space-y-5">
                    {education && education.length > 0 && (
                        <section>
                            <h2 className="text-xs font-bold uppercase border-b border-slate-200 mb-2 pb-1 text-slate-700">Education</h2>
                            <div className="space-y-3">
                                {education.map((edu, i) => (
                                    <div key={i}>
                                        <div className="font-bold text-xs">{edu.degree}</div>
                                        <div className="text-xs text-slate-600">{edu.institution}</div>
                                        <div className="text-[10px] text-slate-400">{edu.endDate}</div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {skills && skills.length > 0 && (
                        <section>
                            <h2 className="text-xs font-bold uppercase border-b border-slate-200 mb-2 pb-1 text-slate-700">Expertise</h2>
                            <div className="flex flex-wrap gap-1.5">
                                {skills.map((skill, i) => (
                                    <span key={i} className="px-1.5 py-0.5 bg-slate-100 text-slate-600 text-[10px] rounded border border-slate-200">
                                        {skill}
                                    </span>
                                ))}
                            </div>
                        </section>
                    )}

                    {projects && projects.length > 0 && (
                        <section>
                            <h2 className="text-xs font-bold uppercase border-b border-slate-200 mb-2 pb-1 text-slate-700">{safeSectionTitle(data.sectionTitles?.projects, 'Projects')}</h2>
                            <div className="space-y-3">
                                {projects.map((proj, i) => (
                                    <div key={i}>
                                        <div className="font-bold text-xs">{proj.name}</div>
                                        {proj.url && <div className="text-[10px] text-slate-400">{proj.url}</div>}
                                        {proj.description && <div className="text-xs text-slate-600 leading-tight">{proj.description}</div>}
                                        {proj.bullets && proj.bullets.length > 0 && (
                                            <ul className="list-disc list-outside ml-3 space-y-0.5 mt-1">
                                                {proj.bullets.map((bullet, j) => (
                                                    <li key={j} className="text-[10px] text-slate-600 pl-0.5">{bullet}</li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}
                    {additionalSections && additionalSections.length > 0 && additionalSections.map((section, idx) => (
                        <section key={idx}>
                            <h2 className="text-xs font-bold uppercase border-b border-slate-200 mb-2 pb-1 text-slate-700">
                                {section.subtitle
                                    ? `${safeSectionTitle(section.title, 'Additional Details')} (${section.subtitle})`
                                    : safeSectionTitle(section.title, 'Additional Details')}
                            </h2>
                            {section.note && <p className="text-[11px] text-slate-600 mb-2">{section.note}</p>}
                            <div className="space-y-3">
                                {section.items.map((item, i) => (
                                    <div key={i}>
                                        <div className="font-bold text-xs">{item.heading}</div>
                                        {(item.meta || item.url) && (
                                            <div className="text-[10px] text-slate-400">{[item.meta, item.url].filter(Boolean).join(' · ')}</div>
                                        )}
                                        {item.text && <div className="text-xs text-slate-600 leading-tight">{item.text}</div>}
                                        {item.bullets && item.bullets.length > 0 && (
                                            <ul className="list-disc list-outside ml-3 space-y-0.5 mt-1">
                                                {item.bullets.map((bullet, j) => (
                                                    <li key={j} className="text-[10px] text-slate-600 pl-0.5">{bullet}</li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </section>
                    ))}
                </div>
            </div>
        </div>
    );
};
