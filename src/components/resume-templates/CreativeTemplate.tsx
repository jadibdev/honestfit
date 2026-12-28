import { ResumeContent } from '@/lib/types';
import { formatDateRange, safeSectionTitle } from '@/lib/templates';

export const CreativeTemplate = ({ data }: { data: ResumeContent }) => {
    const { profile, experience, projects, education, skills, additionalSections } = data;

    return (
        <div className="font-mono bg-white text-slate-800 min-h-[800px] text-sm">
            {/* Dark Header */}
            <header className="bg-slate-900 text-white p-8 flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold tracking-tighter mb-1 font-mono">{profile.firstName} {profile.lastName}</h1>
                    <p className="text-slate-400 text-xs uppercase tracking-[0.2em]">{profile.title || 'Creative Professional'}</p>
                </div>
                <div className="text-right text-xs text-slate-400 space-y-1 font-mono">
                    <p>{profile.email}</p>
                    <p>{profile.phone}</p>
                    <p>{profile.location}</p>
                    {profile.website && <p>{profile.website}</p>}
                </div>
            </header>

            <div className="px-8 pb-8 space-y-8">
                {profile.summary && (
                    <section>
                        <h2 className="text-lg font-bold text-slate-900 border-b-2 border-slate-900 mb-3 pb-1 inline-block">
                            {'// BIO'}
                        </h2>
                        <p className="text-slate-600 leading-relaxed text-xs">{profile.summary}</p>
                    </section>
                )}

                {experience && experience.length > 0 && (
                    <section>
                        <h2 className="text-lg font-bold text-slate-900 border-b-2 border-slate-900 mb-4 pb-1 inline-block">
                            {'// ' + safeSectionTitle(data.sectionTitles?.experience, 'EXPERIENCE').toUpperCase().replace(/ /g, '_')}
                        </h2>
                        <div className="space-y-6">
                            {experience.map((job: any, i) => (
                                <div key={i} className="pl-4 border-l-2 border-slate-200">
                                    <div className="flex justify-between items-baseline mb-1">
                                        <h3 className="font-bold text-sm">{job.role}</h3>
                                        <span className="text-xs font-bold text-slate-900">
                                            {formatDateRange(job.startDate, job.endDate, ' -> ')}
                                        </span>
                                    </div>
                                    <div className="text-xs text-slate-500 italic mb-2">
                                        {job.location ? `${job.company} @ ${job.location}` : job.company}
                                    </div>
                                    <ul className="space-y-1">
                                        {(job.bullets || []).map((bullet: string, j: number) => (
                                            <li key={j} className="text-xs text-slate-600 flex items-start">
                                                <span className="mr-2 text-slate-900 font-bold">{'>'}</span>
                                                {bullet}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {projects && projects.length > 0 && (
                    <section>
                        <h2 className="text-lg font-bold text-slate-900 border-b-2 border-slate-900 mb-4 pb-1 inline-block">
                            {'// ' + safeSectionTitle(data.sectionTitles?.projects, 'PROJECTS').toUpperCase().replace(/ /g, '_')}
                        </h2>
                        <div className="space-y-6">
                            {projects.map((project: any, i) => (
                                <div key={i} className="pl-4 border-l-2 border-slate-200">
                                    <div className="flex justify-between items-baseline mb-1">
                                        <h3 className="font-bold text-sm">{project.name}</h3>
                                        {project.url && (
                                            <span className="text-xs text-slate-500">{project.url}</span>
                                        )}
                                    </div>
                                    <div className="text-xs text-slate-500 italic mb-2">{project.description}</div>
                                    <ul className="space-y-1">
                                        {(project.bullets || []).map((bullet: string, j: number) => (
                                            <li key={j} className="text-xs text-slate-600 flex items-start">
                                                <span className="mr-2 text-slate-900 font-bold">{'>'}</span>
                                                {bullet}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {additionalSections && additionalSections.length > 0 && additionalSections.map((section, idx) => (
                    <section key={idx}>
                        <h2 className="text-lg font-bold text-slate-900 border-b-2 border-slate-900 mb-3 pb-1 inline-block">
                            {'// ' + safeSectionTitle(section.title, 'ADDITIONAL').toUpperCase().replace(/\s*·\s*/g, '·').replace(/ +/g, '_').replace(/·/g, ' · ')}
                            {section.subtitle ? ` [${section.subtitle}]` : ''}
                        </h2>
                        {section.note && <p className="text-xs text-slate-600 mb-3">{section.note}</p>}
                        <div className="space-y-5">
                            {section.items.map((item, i) => (
                                <div key={i} className="pl-4 border-l-2 border-slate-200">
                                    <div className="flex justify-between items-baseline mb-1">
                                        <h3 className="font-bold text-sm">{item.heading}</h3>
                                        {(item.meta || item.url) && (
                                            <span className="text-xs text-slate-500">{[item.meta, item.url].filter(Boolean).join(' · ')}</span>
                                        )}
                                    </div>
                                    {item.text && <div className="text-xs text-slate-500 italic mb-2">{item.text}</div>}
                                    {item.bullets && item.bullets.length > 0 && (
                                        <ul className="space-y-1">
                                            {item.bullets.map((bullet, j) => (
                                                <li key={j} className="text-xs text-slate-600 flex items-start">
                                                    <span className="mr-2 text-slate-900 font-bold">{'>'}</span>
                                                    {bullet}
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            ))}
                        </div>
                    </section>
                ))}

                {skills && skills.length > 0 && (
                    <section>
                        <h2 className="text-lg font-bold text-slate-900 border-b-2 border-slate-900 mb-3 pb-1 inline-block">
                            {'// ' + safeSectionTitle(data.sectionTitles?.skills, 'SKILL_STACK').toUpperCase().replace(/ /g, '_')}
                        </h2>
                        <div className="border border-dashed border-slate-900 p-3 flex flex-wrap gap-2">
                            {skills.map((skill, i) => (
                                <span key={i} className="text-xs font-bold text-slate-700">
                                    #{skill}
                                </span>
                            ))}
                        </div>
                    </section>
                )}

                {education && education.length > 0 && (
                    <section>
                        <h2 className="text-lg font-bold text-slate-900 border-b-2 border-slate-900 mb-3 pb-1 inline-block">
                            {'// ' + safeSectionTitle(data.sectionTitles?.education, 'EDUCATION').toUpperCase().replace(/ /g, '_')}
                        </h2>
                        <div className="space-y-2">
                            {education.map((edu, i) => (
                                <div key={i}>
                                    <div className="font-bold text-sm">{edu.degree}</div>
                                    <div className="text-xs text-slate-500">{edu.institution}, {edu.endDate}</div>
                                </div>
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </div>
    );
};
