
import { ResumeContent } from '@/lib/types';
import { formatDateRange, safeSectionTitle } from '@/lib/templates';
import { Mail, MapPin, Phone, Linkedin, Globe } from 'lucide-react';

export const ModernTemplate = ({ data }: { data: ResumeContent }) => {
    const { profile, experience, education, skills, projects, additionalSections } = data;

    return (
        <div className="p-10 bg-white text-slate-800 font-sans min-h-[800px]">
            {/* Header with Blue Accent */}
            <header className="flex justify-between items-start mb-10 border-l-4 border-blue-600 pl-6">
                <div>
                    <h1 className="text-5xl font-extrabold tracking-tight text-slate-900 mb-2">
                        {profile.firstName} <span className="text-blue-600">{profile.lastName}</span>
                    </h1>
                    <p className="text-xl text-slate-500 font-medium uppercase tracking-wider">{profile.title}</p>
                </div>
                <div className="text-right space-y-1 text-sm text-slate-600">
                    {profile.email && <div className="font-medium">{profile.email}</div>}
                    {profile.phone && <div>{profile.phone}</div>}
                    {profile.location && <div>{profile.location}</div>}
                    {profile.linkedin && <div className="text-blue-600">{profile.linkedin}</div>}
                </div>
            </header>

            {/* Content */}
            <div className="space-y-8">
                {profile.summary && (
                    <section>
                        <h2 className="text-blue-600 font-bold text-sm uppercase tracking-wider mb-3 flex items-center">
                            Profile <span className="flex-1 ml-4 h-px bg-slate-100"></span>
                        </h2>
                        <p className="text-slate-600 leading-relaxed text-sm">{profile.summary}</p>
                    </section>
                )}

                {experience && experience.length > 0 && (
                    <section>
                        <h2 className="text-blue-600 font-bold text-sm uppercase tracking-wider mb-6 flex items-center">
                            {safeSectionTitle(data.sectionTitles?.experience, 'Experience')} <span className="flex-1 ml-4 h-px bg-slate-100"></span>
                        </h2>
                        <div className="space-y-8">
                            {experience.map((job: any, i) => (
                                <div key={i} className="relative pl-6 border-l md:border-l-0 md:pl-0">
                                    <div className="flex flex-col md:flex-row justify-between md:items-baseline mb-2">
                                        <h3 className="font-bold text-lg text-slate-900">{job.role || job.position || 'Role Title Missing'}</h3>
                                        <span className="text-sm font-bold text-blue-600">{formatDateRange(job.startDate, job.endDate, ' — ')}</span>
                                    </div>
                                    <div className="text-slate-500 font-medium mb-3">
                                        {job.location ? `${job.company} • ${job.location}` : job.company}
                                    </div>
                                    <ul className="space-y-2">
                                        {(job.bullets || job.highlights || []).map((bullet: string, j: number) => (
                                            <li key={j} className="text-sm text-slate-600 leading-relaxed flex items-start">
                                                <span className="text-blue-400 mr-2">›</span>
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
                        <h2 className="text-blue-600 font-bold text-sm uppercase tracking-wider mb-6 flex items-center">
                            {safeSectionTitle(data.sectionTitles?.projects, 'Projects')} <span className="flex-1 ml-4 h-px bg-slate-100"></span>
                        </h2>
                        <div className="space-y-6">
                            {projects.map((proj, i) => (
                                <div key={i} className="relative pl-6 border-l md:border-l-0 md:pl-0">
                                    <div className="flex flex-col md:flex-row justify-between md:items-baseline mb-1">
                                        <h3 className="font-bold text-lg text-slate-900">{proj.name}</h3>
                                        {proj.url && <span className="text-xs font-medium text-blue-600">{proj.url}</span>}
                                    </div>
                                    {proj.description && <div className="text-slate-500 font-medium text-sm mb-2">{proj.description}</div>}
                                    {proj.bullets && proj.bullets.length > 0 && (
                                        <ul className="space-y-2">
                                            {proj.bullets.map((bullet, j) => (
                                                <li key={j} className="text-sm text-slate-600 leading-relaxed flex items-start">
                                                    <span className="text-blue-400 mr-2">›</span>
                                                    {bullet}
                                                </li>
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
                        <h2 className="text-blue-600 font-bold text-sm uppercase tracking-wider mb-4 flex items-center">
                            {safeSectionTitle(section.title, 'Additional Details')} <span className="flex-1 ml-4 h-px bg-slate-100"></span>
                            {section.subtitle && <span className="ml-4 text-xs font-medium text-slate-400 normal-case tracking-normal">{section.subtitle}</span>}
                        </h2>
                        {section.note && <p className="text-sm text-slate-600 mb-4">{section.note}</p>}
                        <div className="space-y-5">
                            {section.items.map((item, i) => (
                                <div key={i} className="relative pl-6 border-l md:border-l-0 md:pl-0">
                                    <div className="flex flex-col md:flex-row justify-between md:items-baseline mb-1">
                                        <h3 className="font-bold text-base text-slate-900">{item.heading}</h3>
                                        {(item.meta || item.url) && (
                                            <span className="text-xs font-medium text-blue-600">{[item.meta, item.url].filter(Boolean).join(' · ')}</span>
                                        )}
                                    </div>
                                    {item.text && <div className="text-slate-500 font-medium text-sm mb-2">{item.text}</div>}
                                    {item.bullets && item.bullets.length > 0 && (
                                        <ul className="space-y-1.5">
                                            {item.bullets.map((bullet, j) => (
                                                <li key={j} className="text-sm text-slate-600 leading-relaxed flex items-start">
                                                    <span className="text-blue-400 mr-2">›</span>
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

                <div className={`grid grid-cols-1 gap-10 ${education && education.length > 0 ? 'md:grid-cols-2' : ''}`}>
                    {education && education.length > 0 && (
                        <section>
                            <h2 className="text-blue-600 font-bold text-sm uppercase tracking-wider mb-4 flex items-center">
                                {safeSectionTitle(data.sectionTitles?.education, 'Education')} <span className="flex-1 ml-4 h-px bg-slate-100"></span>
                            </h2>
                            <div className="space-y-4">
                                {education.map((edu, i) => (
                                    <div key={i}>
                                        <div className="font-bold text-slate-900">{edu.institution}</div>
                                        <div className="text-blue-600 text-sm">{edu.degree}</div>
                                        <div className="text-slate-400 text-xs mt-1">{formatDateRange(edu.startDate, edu.endDate)}</div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    <section>
                        <h2 className="text-blue-600 font-bold text-sm uppercase tracking-wider mb-4 flex items-center">
                            Skills <span className="flex-1 ml-4 h-px bg-slate-100"></span>
                        </h2>
                        <div className="flex flex-wrap gap-2">
                            {(skills || []).map((skill, i) => (
                                <span key={i} className="bg-blue-50 text-blue-700 px-3 py-1 rounded text-xs font-semibold">
                                    {skill}
                                </span>
                            ))}
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
};
