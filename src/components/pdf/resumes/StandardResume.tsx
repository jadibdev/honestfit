
import React from 'react';
import { Page, View, Text, StyleSheet } from '@react-pdf/renderer';
import { ResumeData } from '@/lib/types';
import { formatDateRange, safeSectionTitle } from '@/lib/templates';
import { DESIGN } from '@/lib/design-system';

const styles = StyleSheet.create({
    page: {
        padding: DESIGN.PAGE.MARGINS,
        fontFamily: DESIGN.TYPOGRAPHY.WEIGHTS.regular,
        fontSize: DESIGN.TYPOGRAPHY.SIZES.body,
        lineHeight: DESIGN.TYPOGRAPHY.LINE_HEIGHT.body,
        color: DESIGN.COLORS.text,
    },
    // Header
    header: {
        marginBottom: DESIGN.SPACING.L,
        borderBottomWidth: 1,
        borderBottomColor: DESIGN.COLORS.text,
        paddingBottom: DESIGN.SPACING.M,
    },
    name: {
        fontSize: DESIGN.TYPOGRAPHY.SIZES.name,
        fontFamily: DESIGN.TYPOGRAPHY.WEIGHTS.bold,
        marginBottom: DESIGN.SPACING.S,
        color: DESIGN.COLORS.text,
    },
    title: {
        fontSize: DESIGN.TYPOGRAPHY.SIZES.section,
        color: DESIGN.COLORS.muted,
        marginBottom: DESIGN.SPACING.XS,
    },
    contactRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: DESIGN.SPACING.S,
        fontSize: DESIGN.TYPOGRAPHY.SIZES.meta,
        color: DESIGN.COLORS.muted,
    },

    // Section
    section: {
        marginBottom: DESIGN.SPACING.L,
    },
    sectionTitle: {
        fontSize: DESIGN.TYPOGRAPHY.SIZES.section,
        fontFamily: DESIGN.TYPOGRAPHY.WEIGHTS.bold,
        textTransform: 'uppercase',
        letterSpacing: DESIGN.TYPOGRAPHY.SPACING.letterSpacingSection,
        marginBottom: DESIGN.SPACING.S,
        color: DESIGN.COLORS.text,
    },

    // Items
    item: {
        marginBottom: DESIGN.SPACING.M,
    },
    itemHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        marginBottom: 2,
    },
    itemTitle: {
        fontSize: DESIGN.TYPOGRAPHY.SIZES.subheading,
        fontFamily: DESIGN.TYPOGRAPHY.WEIGHTS.bold,
        color: DESIGN.COLORS.text,
    },
    itemSubtitle: {
        fontSize: DESIGN.TYPOGRAPHY.SIZES.body,
        color: DESIGN.COLORS.text,
    },
    itemMeta: {
        fontSize: DESIGN.TYPOGRAPHY.SIZES.meta,
        color: DESIGN.COLORS.muted,
        fontStyle: 'italic',
    },

    // Bullets
    bulletList: {
        marginTop: DESIGN.SPACING.XS,
    },
    bullet: {
        flexDirection: 'row',
        marginBottom: 2,
    },
    bulletDot: {
        width: 10,
        fontSize: 10,
        color: DESIGN.COLORS.muted,
    },
    bulletText: {
        flex: 1,
        fontSize: DESIGN.TYPOGRAPHY.SIZES.body,
    },

    // Skills
    skillsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
    },
    skillPill: {
        fontSize: DESIGN.TYPOGRAPHY.SIZES.meta,
        backgroundColor: '#F3F4F6', // light gray
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        color: DESIGN.COLORS.text,
    }
});

interface StandardResumeProps {
    data: ResumeData;
}

export const StandardResume = ({ data }: StandardResumeProps) => {
    const { profile, experience, education, skills, projects, additionalSections } = data;

    return (
        <Page size="A4" style={styles.page}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.name}>{profile.firstName} {profile.lastName}</Text>
                {profile.title && <Text style={styles.title}>{profile.title}</Text>}

                <View style={styles.contactRow}>
                    <Text>{profile.email}</Text>
                    {profile.phone && <><Text>•</Text><Text>{profile.phone}</Text></>}
                    {profile.location && <><Text>•</Text><Text>{profile.location}</Text></>}
                    {profile.linkedin && <><Text>•</Text><Text>{profile.linkedin}</Text></>}
                    {profile.website && <><Text>•</Text><Text>{profile.website}</Text></>}
                </View>
            </View>

            {/* Content */}
            {profile.summary && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Summary</Text>
                    <Text>{profile.summary}</Text>
                </View>
            )}

            {experience && experience.length > 0 && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>{safeSectionTitle(data.sectionTitles?.experience, 'Experience')}</Text>
                    {experience.map((job, i) => (
                        <View key={i} style={styles.item} wrap={false}>
                            <View style={styles.itemHeader}>
                                <Text style={styles.itemTitle}>{job.role}</Text>
                                <Text style={styles.itemMeta}>{formatDateRange(job.startDate, job.endDate)}</Text>
                            </View>
                            <View style={styles.itemHeader}>
                                <Text style={styles.itemSubtitle}>{job.company}</Text>
                                <Text style={styles.itemMeta}>{job.location}</Text>
                            </View>

                            <View style={styles.bulletList}>
                                {(job.bullets || []).map((bullet, j) => (
                                    <View key={j} style={styles.bullet}>
                                        <Text style={styles.bulletDot}>•</Text>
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
                    <Text style={styles.sectionTitle}>{safeSectionTitle(data.sectionTitles?.projects, 'Projects')}</Text>
                    {projects.map((proj, i) => (
                        <View key={i} style={styles.item} wrap={false}>
                            <View style={styles.itemHeader}>
                                <Text style={styles.itemTitle}>{proj.name}</Text>
                                {proj.url && <Text style={styles.itemMeta}>{proj.url}</Text>}
                            </View>
                            {proj.description && <Text style={styles.itemSubtitle}>{proj.description}</Text>}
                            {proj.bullets && proj.bullets.length > 0 && (
                                <View style={styles.bulletList}>
                                    {proj.bullets.map((bullet, j) => (
                                        <View key={j} style={styles.bullet}>
                                            <Text style={styles.bulletDot}>•</Text>
                                            <Text style={styles.bulletText}>{bullet}</Text>
                                        </View>
                                    ))}
                                </View>
                            )}
                        </View>
                    ))}
                </View>
            )}

            {/* Additional Sections */}
            {additionalSections && additionalSections.length > 0 && additionalSections.map((section, idx) => (
                <View key={idx} style={styles.section}>
                    <View style={styles.itemHeader}>
                        <Text style={styles.sectionTitle}>{safeSectionTitle(section.title, 'Additional Details')}</Text>
                        {section.subtitle && <Text style={styles.itemMeta}>{section.subtitle}</Text>}
                    </View>
                    {section.note && (
                        <Text style={[styles.itemSubtitle, { marginBottom: 6 }]}>{section.note}</Text>
                    )}
                    {section.items.map((item, i) => (
                        <View key={i} style={styles.item} wrap={false}>
                            <View style={styles.itemHeader}>
                                <Text style={styles.itemTitle}>{item.heading}</Text>
                                {(item.meta || item.url) && (
                                    <Text style={styles.itemMeta}>{[item.meta, item.url].filter(Boolean).join(' · ')}</Text>
                                )}
                            </View>
                            {item.text && <Text style={styles.itemSubtitle}>{item.text}</Text>}
                            {item.bullets && item.bullets.length > 0 && (
                                <View style={styles.bulletList}>
                                    {item.bullets.map((bullet, j) => (
                                        <View key={j} style={styles.bullet}>
                                            <Text style={styles.bulletDot}>•</Text>
                                            <Text style={styles.bulletText}>{bullet}</Text>
                                        </View>
                                    ))}
                                </View>
                            )}
                        </View>
                    ))}
                </View>
            ))}

            {/* Education & Skills Grid Strategy */}
            <View style={{ flexDirection: 'row', gap: DESIGN.SPACING.XL }}>
                {education && education.length > 0 && (
                    <View style={{ flex: 1 }}>
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>{safeSectionTitle(data.sectionTitles?.education, 'Education')}</Text>
                            {education.map((edu, i) => (
                                <View key={i} style={{ marginBottom: DESIGN.SPACING.M }}>
                                    <Text style={[styles.itemTitle, { fontSize: DESIGN.TYPOGRAPHY.SIZES.body }]}>{edu.institution}</Text>
                                    <Text style={styles.itemSubtitle}>{edu.degree}</Text>
                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 }}>
                                        <Text style={styles.itemMeta}>{edu.location}</Text>
                                        <Text style={styles.itemMeta}>{formatDateRange(edu.startDate, edu.endDate)}</Text>
                                    </View>
                                </View>
                            ))}
                        </View>
                    </View>
                )}

                {skills && skills.length > 0 && (
                    <View style={{ flex: 1 }}>
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Skills</Text>
                            <View style={styles.skillsRow}>
                                {skills.map((skill, i) => (
                                    <Text key={i} style={styles.skillPill}>{skill}</Text>
                                ))}
                            </View>
                        </View>
                    </View>
                )}
            </View>
        </Page>
    );
};
