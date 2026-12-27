
import React from 'react';
import { Page, View, Text, StyleSheet } from '@react-pdf/renderer';
import { ResumeData } from '@/lib/types';
import { formatDateRange, safeSectionTitle } from '@/lib/templates';
import { DESIGN } from '@/lib/design-system';

// Creative: Unique header, Courier fonts for "Draft" feel, stylized accents

const styles = StyleSheet.create({
    page: {
        fontFamily: 'Courier',
        fontSize: 10,
        color: '#111827',
        backgroundColor: '#fff',
        padding: 0, // We control padding
    },
    // Header
    headerContainer: {
        backgroundColor: '#1f2937', // Dark Gray
        padding: 30,
        color: '#fff',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    headerLeft: {
        flex: 1,
    },
    name: {
        fontSize: 24,
        fontFamily: 'Courier-Bold',
        letterSpacing: -1,
        marginBottom: 8,
    },
    roleTitle: {
        fontSize: 12,
        color: '#9ca3af',
        textTransform: 'uppercase',
        letterSpacing: 2,
    },
    contactCol: {
        alignItems: 'flex-end',
        gap: 4,
    },
    contactItem: {
        fontSize: 9,
        color: '#d1d5db',
    },

    // Main
    bodyMap: {
        padding: 30,
    },

    // Section
    section: {
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 14,
        fontFamily: 'Courier-Bold',
        color: '#1f2937',
        borderBottomWidth: 3,
        borderBottomColor: '#1f2937',
        paddingBottom: 4,
        marginBottom: 12,
        display: 'flex',
        alignSelf: 'flex-start', // Fit content width
    },

    // Experience Item
    expItem: {
        marginBottom: 16,
        paddingLeft: 12,
        borderLeftWidth: 2,
        borderLeftColor: '#e5e7eb',
    },
    expHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        marginBottom: 4,
    },
    expRole: {
        fontFamily: 'Courier-Bold',
        fontSize: 12,
    },
    expCompany: {
        fontSize: 10,
        color: '#4b5563',
        fontStyle: 'italic',
    },
    bullet: {
        flexDirection: 'row',
        marginBottom: 4,
    },
    bulletChar: {
        width: 15,
        fontSize: 12,
        color: '#1f2937',
    },
    bulletText: {
        flex: 1,
        fontSize: 9,
        lineHeight: 1.4,
    },

    // Skills Box
    skillsBox: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        padding: 12,
        borderWidth: 1,
        borderColor: '#1f2937',
        borderStyle: 'dashed',
    },
    skillItem: {
        fontSize: 9,
        fontFamily: 'Courier-Bold',
    }
});

interface CreativeResumeProps {
    data: ResumeData;
}

export const CreativeResume = ({ data }: CreativeResumeProps) => {
    const { profile, experience, education, skills, projects, additionalSections } = data;

    return (
        <Page size="A4" style={styles.page}>
            <View style={styles.headerContainer}>
                <View style={styles.headerLeft}>
                    <Text style={styles.name}>{profile.firstName} {profile.lastName}</Text>
                    <Text style={styles.roleTitle}>{profile.title || 'Creative Professional'}</Text>
                </View>
                <View style={styles.contactCol}>
                    <Text style={styles.contactItem}>{profile.email}</Text>
                    <Text style={styles.contactItem}>{profile.phone}</Text>
                    <Text style={styles.contactItem}>{profile.location}</Text>
                    {profile.website && <Text style={styles.contactItem}>{profile.website}</Text>}
                </View>
            </View>

            <View style={styles.bodyMap}>
                {profile.summary && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>{'// BIO'}</Text>
                        <Text style={{ fontSize: 9.5, lineHeight: 1.5 }}>{profile.summary}</Text>
                    </View>
                )}

                {experience && experience.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>{'// ' + safeSectionTitle(data.sectionTitles?.experience, 'EXPERIENCE').toUpperCase().replace(/ /g, '_')}</Text>
                        {experience.map((job, i) => (
                            <View key={i} style={styles.expItem} wrap={false}>
                                <View style={styles.expHeader}>
                                    <Text style={styles.expRole}>{job.role}</Text>
                                    <Text style={{ fontSize: 9 }}>{formatDateRange(job.startDate, job.endDate, ' -> ')}</Text>
                                </View>
                                <Text style={styles.expCompany}>{job.location ? `${job.company} @ ${job.location}` : job.company}</Text>

                                <View style={{ marginTop: 8 }}>
                                    {(job.bullets || []).map((bullet, j) => (
                                        <View key={j} style={styles.bullet}>
                                            <Text style={styles.bulletChar}>{'>'}</Text>
                                            <Text style={styles.bulletText}>{bullet}</Text>
                                        </View>
                                    ))}
                                </View>
                            </View>
                        ))}
                    </View>
                )}

                {projects && projects.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>{'// ' + safeSectionTitle(data.sectionTitles?.projects, 'PROJECTS').toUpperCase().replace(/ /g, '_')}</Text>
                        {projects.map((project, i) => (
                            <View key={i} style={styles.expItem} wrap={false}>
                                <View style={styles.expHeader}>
                                    <Text style={styles.expRole}>{project.name}</Text>
                                    {project.url && (
                                        <Text style={{ fontSize: 9, color: '#6b7280' }}>{project.url}</Text>
                                    )}
                                </View>
                                <Text style={styles.expCompany}>{project.description}</Text>

                                <View style={{ marginTop: 8 }}>
                                    {(project.bullets || []).map((bullet, j) => (
                                        <View key={j} style={styles.bullet}>
                                            <Text style={styles.bulletChar}>{'>'}</Text>
                                            <Text style={styles.bulletText}>{bullet}</Text>
                                        </View>
                                    ))}
                                </View>
                            </View>
                        ))}
                    </View>
                )}

                {additionalSections && additionalSections.length > 0 && additionalSections.map((section, idx) => (
                    <View key={idx} style={styles.section}>
                        <Text style={styles.sectionTitle}>
                            {'// ' + safeSectionTitle(section.title, 'ADDITIONAL').toUpperCase().replace(/ /g, '_')}
                            {section.subtitle ? `  [${section.subtitle}]` : ''}
                        </Text>
                        {section.note && (
                            <Text style={[styles.expCompany, { marginBottom: 8 }]}>{section.note}</Text>
                        )}
                        {section.items.map((item, i) => (
                            <View key={i} style={styles.expItem} wrap={false}>
                                <View style={styles.expHeader}>
                                    <Text style={styles.expRole}>{item.heading}</Text>
                                    {(item.meta || item.url) && (
                                        <Text style={{ fontSize: 9, color: '#6b7280' }}>{[item.meta, item.url].filter(Boolean).join(' · ')}</Text>
                                    )}
                                </View>
                                {item.text && <Text style={styles.expCompany}>{item.text}</Text>}
                                {item.bullets && item.bullets.length > 0 && (
                                    <View style={{ marginTop: 6 }}>
                                        {item.bullets.map((bullet, j) => (
                                            <View key={j} style={styles.bullet}>
                                                <Text style={styles.bulletChar}>{'>'}</Text>
                                                <Text style={styles.bulletText}>{bullet}</Text>
                                            </View>
                                        ))}
                                    </View>
                                )}
                            </View>
                        ))}
                    </View>
                ))}

                {skills && skills.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>{'// ' + safeSectionTitle(data.sectionTitles?.skills, 'SKILL_STACK').toUpperCase().replace(/ /g, '_')}</Text>
                        <View style={styles.skillsBox}>
                            {skills.map((skill, i) => (
                                <Text key={i} style={styles.skillItem}>#{skill}</Text>
                            ))}
                        </View>
                    </View>
                )}

                {education && education.length > 0 && (
                    <View style={[styles.section, { marginBottom: 0 }]}>
                        <Text style={styles.sectionTitle}>{'// ' + safeSectionTitle(data.sectionTitles?.education, 'EDUCATION').toUpperCase().replace(/ /g, '_')}</Text>
                        {education.map((edu, i) => (
                            <View key={i} style={{ marginBottom: 4 }}>
                                <Text style={{ fontFamily: 'Courier-Bold' }}>{edu.degree}</Text>
                                <Text style={{ fontSize: 9 }}>{edu.institution}, {edu.endDate}</Text>
                            </View>
                        ))}
                    </View>
                )}
            </View>
        </Page>
    );
};
