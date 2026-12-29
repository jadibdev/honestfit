
import React from 'react';
import { Page, View, Text, StyleSheet } from '@react-pdf/renderer';
import { ResumeData } from '@/lib/types';
import { formatDateRange, safeSectionTitle } from '@/lib/templates';
import { DESIGN } from '@/lib/design-system';

// Compact: High density, 2 columns for experience/skills, minimal spacing

const styles = StyleSheet.create({
    page: {
        padding: 24, // Tighter margin
        fontFamily: 'Helvetica',
        fontSize: 9, // Smaller base
        color: '#111827',
    },
    // Header
    header: {
        marginBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#ccc',
        paddingBottom: 8,
    },
    name: {
        fontSize: 18,
        fontFamily: 'Helvetica-Bold',
        marginBottom: 4,
    },
    contactRow: {
        flexDirection: 'row',
        gap: 12,
        fontSize: 8,
        color: '#4b5563',
    },

    // 2-Column Main Layout
    container: {
        flexDirection: 'row',
        gap: 16,
    },
    leftCol: {
        width: '65%', // Main content
    },
    rightCol: {
        width: '35%', // Sidebar content
    },

    // Section
    section: {
        marginBottom: 10,
    },
    sectionTitle: {
        fontSize: 10,
        fontFamily: 'Helvetica-Bold',
        textTransform: 'uppercase',
        borderBottomWidth: 1,
        borderBottomColor: '#e5e7eb',
        marginBottom: 4,
        paddingBottom: 2,
    },

    // Items
    jobBlock: {
        marginBottom: 8,
    },
    roleLine: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'baseline',
    },
    role: {
        fontFamily: 'Helvetica-Bold',
        fontSize: 10,
    },
    company: {
        fontSize: 9,
        fontStyle: 'italic',
        color: '#374151',
    },
    dates: {
        fontSize: 8,
        color: '#6b7280',
    },
    bullet: {
        flexDirection: 'row',
        marginLeft: 4,
    },
    bulletText: {
        fontSize: 8.5,
        lineHeight: 1.3,
        flex: 1,
    },

    // Skill Tag for compact
    skillText: {
        fontSize: 8,
        backgroundColor: '#f3f4f6',
        padding: '2 4',
        borderRadius: 2,
        marginRight: 4,
        marginBottom: 4,
    }
});

interface CompactResumeProps {
    data: ResumeData;
}

export const CompactResume = ({ data }: CompactResumeProps) => {
    const { profile, experience, education, skills, projects, additionalSections } = data;

    return (
        <Page size="A4" style={styles.page}>
            {/* Compact Header */}
            <View style={styles.header}>
                <View>
                    <Text style={styles.name}>{profile.firstName} {profile.lastName}</Text>
                    {profile.title && <Text style={{ fontSize: 10, color: '#4b5563', marginTop: 2 }}>{profile.title}</Text>}
                </View>
                <View style={[styles.contactRow, { marginTop: 4, flexWrap: 'wrap' }]}>
                    {[profile.email, profile.phone, profile.location, profile.linkedin, profile.website]
                        .filter(Boolean)
                        .map((item, i) => (
                            <React.Fragment key={i}>
                                {i > 0 && <Text>|</Text>}
                                <Text>{item}</Text>
                            </React.Fragment>
                        ))}
                </View>
            </View>

            <View style={styles.container}>
                {/* Main Column */}
                <View style={styles.leftCol}>
                    {profile.summary && (
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Summary</Text>
                            <Text style={{ fontSize: 9, lineHeight: 1.3, textAlign: 'justify' }}>{profile.summary}</Text>
                        </View>
                    )}

                    {experience && experience.length > 0 && (
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>{safeSectionTitle(data.sectionTitles?.experience, 'Key Experience')}</Text>
                            {experience.map((job, i) => (
                                <View key={i} style={styles.jobBlock} wrap={false}>
                                    <View style={styles.roleLine}>
                                        <Text style={styles.role}>{job.role}</Text>
                                        <Text style={styles.dates}>{formatDateRange(job.startDate, job.endDate)}</Text>
                                    </View>
                                    <Text style={styles.company}>{job.location ? `${job.company}, ${job.location}` : job.company}</Text>
                                    <View style={{ marginTop: 2 }}>
                                        {(job.bullets || []).map((bullet, j) => (
                                            <View key={j} style={styles.bullet}>
                                                <Text style={{ fontSize: 8, marginRight: 4 }}>•</Text>
                                                <Text style={styles.bulletText}>{bullet}</Text>
                                            </View>
                                        ))}
                                    </View>
                                </View>
                            ))}
                        </View>
                    )}
                </View>

                {/* Sidebar Column */}
                <View style={styles.rightCol}>
                    {education && education.length > 0 && (
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Education</Text>
                            {education.map((edu, i) => (
                                <View key={i} style={{ marginBottom: 6 }}>
                                    <Text style={{ fontSize: 9, fontWeight: 'bold' }}>{edu.degree}</Text>
                                    <Text style={{ fontSize: 8 }}>{edu.institution}</Text>
                                    <Text style={{ fontSize: 8, color: '#6b7280' }}>{edu.endDate}</Text>
                                </View>
                            ))}
                        </View>
                    )}

                    {skills && skills.length > 0 && (
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Expertise</Text>
                            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                                {skills.map((skill, i) => (
                                    <Text key={i} style={styles.skillText}>{skill}</Text>
                                ))}
                            </View>
                        </View>
                    )}

                    {projects && projects.length > 0 && (
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>{safeSectionTitle(data.sectionTitles?.projects, 'Projects')}</Text>
                            {projects.map((proj, i) => (
                                <View key={i} style={{ marginBottom: 6 }} wrap={false}>
                                    <Text style={{ fontSize: 9, fontWeight: 'bold' }}>{proj.name}</Text>
                                    {proj.url && <Text style={{ fontSize: 7.5, color: '#64748b' }}>{proj.url}</Text>}
                                    {proj.description && <Text style={{ fontSize: 8 }}>{proj.description}</Text>}
                                    {(proj.bullets || []).map((bullet, j) => (
                                        <Text key={j} style={{ fontSize: 7.5, marginTop: 1 }}>• {bullet}</Text>
                                    ))}
                                </View>
                            ))}
                        </View>
                    )}
                    {additionalSections && additionalSections.length > 0 && additionalSections.map((section, idx) => (
                        <View key={idx} style={styles.section}>
                            <Text style={styles.sectionTitle}>
                                {section.subtitle
                                    ? `${safeSectionTitle(section.title, 'Additional Details')} (${section.subtitle})`
                                    : safeSectionTitle(section.title, 'Additional Details')}
                            </Text>
                            {section.note && (
                                <Text style={{ fontSize: 8, color: '#475569', marginBottom: 4 }}>{section.note}</Text>
                            )}
                            {section.items.map((item, i) => (
                                <View key={i} style={{ marginBottom: 6 }} wrap={false}>
                                    <Text style={{ fontSize: 9, fontWeight: 'bold' }}>{item.heading}</Text>
                                    {(item.meta || item.url) && (
                                        <Text style={{ fontSize: 7.5, color: '#64748b' }}>{[item.meta, item.url].filter(Boolean).join(' · ')}</Text>
                                    )}
                                    {item.text && <Text style={{ fontSize: 8 }}>{item.text}</Text>}
                                    {(item.bullets || []).map((bullet, j) => (
                                        <Text key={j} style={{ fontSize: 7.5, marginTop: 1 }}>• {bullet}</Text>
                                    ))}
                                </View>
                            ))}
                        </View>
                    ))}
                </View>
            </View>
        </Page>
    );
};
