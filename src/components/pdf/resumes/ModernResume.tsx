
import React from 'react';
import { Page, View, Text, StyleSheet } from '@react-pdf/renderer';
import { ResumeData } from '@/lib/types';
import { formatDateRange, safeSectionTitle } from '@/lib/templates';
import { DESIGN } from '@/lib/design-system';

// Modern: Bold Header, Blue Accents, Clean layout

const styles = StyleSheet.create({
    page: {
        padding: DESIGN.PAGE.MARGINS,
        fontFamily: 'Helvetica',
        fontSize: DESIGN.TYPOGRAPHY.SIZES.body,
        color: DESIGN.COLORS.text,
    },
    // Header
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: DESIGN.SPACING.L,
        borderLeftWidth: 4,
        borderLeftColor: '#2563eb', // Blue-600
        paddingLeft: 16,
    },
    headerLeft: {
        flex: 1,
    },
    headerRight: {
        alignItems: 'flex-end',
        gap: 2,
    },
    name: {
        fontSize: 28, // Bigger than standard
        fontFamily: 'Helvetica-Bold',
        letterSpacing: -0.5,
        color: DESIGN.COLORS.text,
        lineHeight: 1,
    },
    nameAccent: {
        color: '#2563eb',
    },
    title: {
        fontSize: DESIGN.TYPOGRAPHY.SIZES.section,
        color: DESIGN.COLORS.muted,
        marginTop: 4,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    contactText: {
        fontSize: 9,
        color: DESIGN.COLORS.muted,
    },

    // Sections
    section: {
        marginBottom: DESIGN.SPACING.L,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: DESIGN.SPACING.M,
        gap: 8,
    },
    sectionTitle: {
        fontSize: 12,
        fontFamily: 'Helvetica-Bold',
        color: '#2563eb', // Blue accent
        textTransform: 'uppercase', // Stylistic choice
    },
    sectionLine: {
        flex: 1,
        height: 1,
        backgroundColor: '#e2e8f0', // Slate-200
    },

    // Items
    jobBlock: {
        marginBottom: DESIGN.SPACING.M,
    },
    jobHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'baseline',
    },
    role: {
        fontSize: 11,
        fontFamily: 'Helvetica-Bold',
        color: DESIGN.COLORS.text,
    },
    company: {
        fontSize: 10,
        color: DESIGN.COLORS.muted,
    },
    dates: {
        fontSize: 9,
        color: DESIGN.COLORS.muted,
        fontFamily: 'Helvetica-Bold',
    },
    bullet: {
        flexDirection: 'row',
        marginTop: 2,
        marginBottom: 2,
    },
    bulletPoint: {
        width: 12,
        fontSize: 12,
        color: '#2563eb',
        lineHeight: 1.2,
    },
    bulletText: {
        flex: 1,
        fontSize: 9,
        lineHeight: 1.5,
        color: '#334155', // Slate-700
    },

    // Skills Grid
    skillsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    skillTag: {
        fontSize: 9,
        color: '#2563eb',
        backgroundColor: '#eff6ff', // Blue-50
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 4,
    }
});

interface ModernResumeProps {
    data: ResumeData;
}

export const ModernResume = ({ data }: ModernResumeProps) => {
    const { profile, experience, education, skills, projects, additionalSections } = data;

    return (
        <Page size="A4" style={styles.page}>
            {/* Header */}
            <View style={styles.header}>
                <View style={styles.headerLeft}>
                    <Text style={styles.name}>
                        {profile.firstName} <Text style={styles.nameAccent}>{profile.lastName}</Text>
                    </Text>
                    <Text style={styles.title}>{profile.title}</Text>
                    <Text style={[styles.contactText, { marginTop: 6, color: '#64748b' }]}>{profile.location}</Text>
                </View>
                <View style={styles.headerRight}>
                    <Text style={styles.contactText}>{profile.email}</Text>
                    <Text style={styles.contactText}>{profile.phone}</Text>
                    {profile.linkedin && <Text style={styles.contactText}>{profile.linkedin}</Text>}
                    {profile.website && <Text style={styles.contactText}>{profile.website}</Text>}
                </View>
            </View>

            {/* Profile */}
            {profile.summary && (
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>profile</Text>
                        <View style={styles.sectionLine} />
                    </View>
                    <Text style={{ fontSize: 9, lineHeight: 1.6, color: '#334155' }}>
                        {profile.summary}
                    </Text>
                </View>
            )}

            {/* Experience */}
            {experience && experience.length > 0 && (
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>{safeSectionTitle(data.sectionTitles?.experience, 'experience').toLowerCase()}</Text>
                        <View style={styles.sectionLine} />
                    </View>
                    {experience.map((job, i) => (
                        <View key={i} style={styles.jobBlock} wrap={false}>
                            <View style={styles.jobHeader}>
                                <Text style={styles.role}>{job.role}</Text>
                                <Text style={styles.dates}>{formatDateRange(job.startDate, job.endDate)}</Text>
                            </View>
                            <Text style={[styles.company, { marginBottom: 4 }]}>
                                {job.location ? `${job.company}  |  ${job.location}` : job.company}
                            </Text>
                            {(job.bullets || []).map((bullet, j) => (
                                <View key={j} style={styles.bullet}>
                                    <Text style={styles.bulletPoint}>›</Text>
                                    <Text style={styles.bulletText}>{bullet}</Text>
                                </View>
                            ))}
                        </View>
                    ))}
                </View>
            )}

            {projects && projects.length > 0 && (
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>{safeSectionTitle(data.sectionTitles?.projects, 'projects').toLowerCase()}</Text>
                        <View style={styles.sectionLine} />
                    </View>
                    {projects.map((proj, i) => (
                        <View key={i} style={styles.jobBlock} wrap={false}>
                            <View style={styles.jobHeader}>
                                <Text style={styles.role}>{proj.name}</Text>
                                {proj.url && <Text style={styles.dates}>{proj.url}</Text>}
                            </View>
                            {proj.description && <Text style={[styles.company, { marginBottom: 4 }]}>{proj.description}</Text>}
                            {(proj.bullets || []).map((bullet, j) => (
                                <View key={j} style={styles.bullet}>
                                    <Text style={styles.bulletPoint}>›</Text>
                                    <Text style={styles.bulletText}>{bullet}</Text>
                                </View>
                            ))}
                        </View>
                    ))}
                </View>
            )}

            {/* Additional Sections */}
            {additionalSections && additionalSections.length > 0 && additionalSections.map((section, idx) => (
                <View key={idx} style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>{safeSectionTitle(section.title, 'additional').toLowerCase()}</Text>
                        <View style={styles.sectionLine} />
                        {section.subtitle && <Text style={[styles.dates, { marginLeft: 8 }]}>{section.subtitle}</Text>}
                    </View>
                    {section.note && (
                        <Text style={[styles.company, { marginBottom: 6 }]}>{section.note}</Text>
                    )}
                    {section.items.map((item, i) => (
                        <View key={i} style={styles.jobBlock} wrap={false}>
                            <View style={styles.jobHeader}>
                                <Text style={styles.role}>{item.heading}</Text>
                                {(item.meta || item.url) && (
                                    <Text style={styles.dates}>{[item.meta, item.url].filter(Boolean).join(' · ')}</Text>
                                )}
                            </View>
                            {item.text && <Text style={[styles.company, { marginBottom: 4 }]}>{item.text}</Text>}
                            {(item.bullets || []).map((bullet, j) => (
                                <View key={j} style={styles.bullet}>
                                    <Text style={styles.bulletPoint}>›</Text>
                                    <Text style={styles.bulletText}>{bullet}</Text>
                                </View>
                            ))}
                        </View>
                    ))}
                </View>
            ))}

            {/* Education & Skills Split */}
            <View style={{ flexDirection: 'row', gap: 24 }}>
                {education && education.length > 0 && (
                    <View style={{ flex: 1 }}>
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionTitle}>{safeSectionTitle(data.sectionTitles?.education, 'education').toLowerCase()}</Text>
                            <View style={styles.sectionLine} />
                        </View>
                        {education.map((edu, i) => (
                            <View key={i} style={{ marginBottom: 12 }}>
                                <Text style={{ fontSize: 10, fontFamily: 'Helvetica-Bold' }}>{edu.institution}</Text>
                                <Text style={{ fontSize: 9, color: '#2563eb' }}>{edu.degree}</Text>
                                <Text style={{ fontSize: 9, color: '#64748b', fontStyle: 'italic' }}>{edu.endDate}</Text>
                            </View>
                        ))}
                    </View>
                )}

                {skills && skills.length > 0 && (
                    <View style={{ flex: 1 }}>
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionTitle}>expertise</Text>
                            <View style={styles.sectionLine} />
                        </View>
                        <View style={styles.skillsGrid}>
                            {skills.map((skill, i) => (
                                <Text key={i} style={styles.skillTag}>{skill}</Text>
                            ))}
                        </View>
                    </View>
                )}
            </View>
        </Page>
    );
};
