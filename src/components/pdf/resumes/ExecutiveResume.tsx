
import React from 'react';
import { Page, View, Text, StyleSheet } from '@react-pdf/renderer';
import { ResumeData } from '@/lib/types';
import { formatDateRange, safeSectionTitle } from '@/lib/templates';
import { DESIGN } from '@/lib/design-system';

// Executive uses a Sidebar layout (30% Left, 70% Right)
// and Serif fonts for headers

const styles = StyleSheet.create({
    page: {
        flexDirection: 'row',
        backgroundColor: DESIGN.COLORS.white,
    },
    // Left Sidebar
    sidebar: {
        width: '32%',
        backgroundColor: '#F8FAFC', // Slate 50
        padding: DESIGN.SPACING.L,
        paddingTop: DESIGN.SPACING.XXL,
        borderRightWidth: 1,
        borderRightColor: DESIGN.COLORS.border,
        height: '100%',
    },
    // Right Main Content
    main: {
        width: '68%',
        padding: DESIGN.SPACING.L,
        paddingTop: DESIGN.SPACING.XXL,
        paddingRight: DESIGN.SPACING.XL,
    },

    // Typography Overrides for Executive
    name: {
        fontSize: 24,
        fontFamily: 'Times-Roman',
        color: DESIGN.COLORS.accentDark,
        marginBottom: DESIGN.SPACING.S,
        lineHeight: 1,
    },
    title: {
        fontSize: DESIGN.TYPOGRAPHY.SIZES.section,
        color: DESIGN.COLORS.primary,
        marginBottom: DESIGN.SPACING.L,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },

    // Sidebar Items
    sidebarSection: {
        marginBottom: DESIGN.SPACING.XL,
    },
    sidebarTitle: {
        fontSize: 10,
        fontFamily: 'Helvetica-Bold',
        color: DESIGN.COLORS.text,
        textTransform: 'uppercase',
        letterSpacing: 1,
        borderBottomWidth: 1,
        borderBottomColor: DESIGN.COLORS.primary,
        paddingBottom: 4,
        marginBottom: DESIGN.SPACING.M,
    },
    contactItem: {
        marginBottom: DESIGN.SPACING.S,
        fontSize: 9,
        color: DESIGN.COLORS.muted,
    },
    skillItem: {
        marginBottom: 4,
        fontSize: 9,
        color: DESIGN.COLORS.text,
    },

    // Main Content Items
    mainSection: {
        marginBottom: DESIGN.SPACING.XL,
    },
    mainSectionTitle: {
        fontSize: 14,
        fontFamily: 'Times-Roman',
        color: DESIGN.COLORS.accentDark,
        borderBottomWidth: 1,
        borderBottomColor: DESIGN.COLORS.border,
        paddingBottom: DESIGN.SPACING.S,
        marginBottom: DESIGN.SPACING.L,
        textTransform: 'uppercase',
        letterSpacing: 2,
    },
    experienceItem: {
        marginBottom: DESIGN.SPACING.L,
    },
    role: {
        fontSize: 12,
        fontFamily: 'Helvetica-Bold',
        color: DESIGN.COLORS.text,
    },
    companyLine: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    companyName: {
        fontSize: 10,
        color: DESIGN.COLORS.primary,
        fontFamily: 'Helvetica-Bold',
    },
    dates: {
        fontSize: 9,
        color: DESIGN.COLORS.muted,
        fontStyle: 'italic',
    },
    bullet: {
        flexDirection: 'row',
        marginBottom: 3,
        paddingLeft: 4,
    },
    bulletText: {
        fontSize: 9,
        color: DESIGN.COLORS.text,
        lineHeight: 1.5,
        flex: 1,
    },
});

interface ExecutiveResumeProps {
    data: ResumeData;
}

export const ExecutiveResume = ({ data }: ExecutiveResumeProps) => {
    const { profile, experience, education, skills, projects, additionalSections } = data;

    return (
        <Page size="A4" style={styles.page}>
            {/* LEFT SIDEBAR */}
            <View style={styles.sidebar}>
                <View style={styles.sidebarSection}>
                    <Text style={styles.name}>{profile.firstName}</Text>
                    <Text style={[styles.name, { marginBottom: 12, color: DESIGN.COLORS.primary }]}>{profile.lastName}</Text>
                    <Text style={styles.title}>{profile.title}</Text>
                </View>

                <View style={styles.sidebarSection}>
                    <Text style={styles.sidebarTitle}>Contact</Text>
                    <Text style={styles.contactItem}>{profile.email}</Text>
                    <Text style={styles.contactItem}>{profile.phone}</Text>
                    <Text style={styles.contactItem}>{profile.location}</Text>
                    {profile.linkedin && <Text style={styles.contactItem}>{profile.linkedin}</Text>}
                    {profile.website && <Text style={styles.contactItem}>{profile.website}</Text>}
                </View>

                {skills && skills.length > 0 && (
                    <View style={styles.sidebarSection}>
                        <Text style={styles.sidebarTitle}>Expertise</Text>
                        {skills.map((skill, i) => (
                            <Text key={i} style={styles.skillItem}>• {skill}</Text>
                        ))}
                    </View>
                )}

                {education && education.length > 0 && (
                    <View style={styles.sidebarSection}>
                        <Text style={styles.sidebarTitle}>{safeSectionTitle(data.sectionTitles?.education, 'Education')}</Text>
                        {education.map((edu, i) => (
                            <View key={i} style={{ marginBottom: 12 }}>
                                <Text style={{ fontSize: 9, fontWeight: 'bold' }}>{edu.degree}</Text>
                                <Text style={{ fontSize: 9, color: DESIGN.COLORS.muted }}>{edu.institution}</Text>
                                <Text style={{ fontSize: 8, color: DESIGN.COLORS.muted, fontStyle: 'italic' }}>{edu.endDate}</Text>
                            </View>
                        ))}
                    </View>
                )}
            </View>

            {/* RIGHT MAIN CONTENT */}
            <View style={styles.main}>
                {profile.summary && (
                    <View style={styles.mainSection}>
                        <Text style={styles.mainSectionTitle}>Executive Profile</Text>
                        <Text style={{ fontSize: 10, lineHeight: 1.6, textAlign: 'justify' }}>{profile.summary}</Text>
                    </View>
                )}

                {experience && experience.length > 0 && (
                    <View style={styles.mainSection}>
                        <Text style={styles.mainSectionTitle}>{safeSectionTitle(data.sectionTitles?.experience, 'Professional Experience')}</Text>
                        {experience.map((job, i) => (
                            <View key={i} style={styles.experienceItem} wrap={false}>
                                <View style={{ marginBottom: 2 }}>
                                    <Text style={styles.role}>{job.role}</Text>
                                </View>
                                <View style={styles.companyLine}>
                                    <Text style={styles.companyName}>{job.location ? `${job.company} | ${job.location}` : job.company}</Text>
                                    <Text style={styles.dates}>{formatDateRange(job.startDate, job.endDate)}</Text>
                                </View>
                                <View style={{ marginTop: 4 }}>
                                    {(job.bullets || []).map((bullet, j) => (
                                        <View key={j} style={styles.bullet}>
                                            <Text style={{ width: 10, fontSize: 10, color: DESIGN.COLORS.primary }}>▪</Text>
                                            <Text style={styles.bulletText}>{bullet}</Text>
                                        </View>
                                    ))}
                                </View>
                            </View>
                        ))}
                    </View>
                )}

                {projects && projects.length > 0 && (
                    <View style={styles.mainSection}>
                        <Text style={styles.mainSectionTitle}>{safeSectionTitle(data.sectionTitles?.projects, 'Projects')}</Text>
                        {projects.map((proj, i) => (
                            <View key={i} style={styles.experienceItem} wrap={false}>
                                <View style={styles.companyLine}>
                                    <Text style={styles.role}>{proj.name}</Text>
                                    {proj.url && <Text style={styles.dates}>{proj.url}</Text>}
                                </View>
                                {proj.description && <Text style={styles.companyName}>{proj.description}</Text>}
                                {proj.bullets && proj.bullets.length > 0 && (
                                    <View style={{ marginTop: 4 }}>
                                        {proj.bullets.map((bullet, j) => (
                                            <View key={j} style={styles.bullet}>
                                                <Text style={{ width: 10, fontSize: 10, color: DESIGN.COLORS.primary }}>▪</Text>
                                                <Text style={styles.bulletText}>{bullet}</Text>
                                            </View>
                                        ))}
                                    </View>
                                )}
                            </View>
                        ))}
                    </View>
                )}
                {additionalSections && additionalSections.length > 0 && additionalSections.map((section, idx) => (
                    <View key={idx} style={styles.mainSection}>
                        <Text style={styles.mainSectionTitle}>
                            {section.subtitle
                                ? `${safeSectionTitle(section.title, 'Additional Details')} (${section.subtitle})`
                                : safeSectionTitle(section.title, 'Additional Details')}
                        </Text>
                        {section.note && (
                            <Text style={[styles.companyName, { marginBottom: 6 }]}>{section.note}</Text>
                        )}
                        {section.items.map((item, i) => (
                            <View key={i} style={styles.experienceItem} wrap={false}>
                                <View style={styles.companyLine}>
                                    <Text style={styles.role}>{item.heading}</Text>
                                    {(item.meta || item.url) && (
                                        <Text style={styles.dates}>{[item.meta, item.url].filter(Boolean).join(' · ')}</Text>
                                    )}
                                </View>
                                {item.text && <Text style={styles.companyName}>{item.text}</Text>}
                                {item.bullets && item.bullets.length > 0 && (
                                    <View style={{ marginTop: 4 }}>
                                        {item.bullets.map((bullet, j) => (
                                            <View key={j} style={styles.bullet}>
                                                <Text style={{ width: 10, fontSize: 10, color: DESIGN.COLORS.primary }}>▪</Text>
                                                <Text style={styles.bulletText}>{bullet}</Text>
                                            </View>
                                        ))}
                                    </View>
                                )}
                            </View>
                        ))}
                    </View>
                ))}
            </View>
        </Page>
    );
};
