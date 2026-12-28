import React from 'react';
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';
import { ResumeContent, CoverLetterData } from '@/lib/types';

// Standard fonts (Helvetica) do not need registration

const styles = StyleSheet.create({
    page: { padding: 40, fontFamily: 'Helvetica', fontSize: 11, lineHeight: 1.6, color: '#333' },
    // Standard
    headerStd: { marginBottom: 30, borderBottomWidth: 1, borderBottomColor: '#eee', paddingBottom: 15 },
    nameStd: { fontSize: 18, fontWeight: 'bold', color: '#1a365d', marginBottom: 5 },
    contactStd: { fontSize: 10, color: '#666' },

    // Executive
    headerExec: { marginBottom: 40, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: '#065f46', paddingBottom: 20, backgroundColor: '#f0fdf4', marginHorizontal: -40, paddingHorizontal: 40, paddingTop: 40, marginTop: -40 },
    nameExec: { fontSize: 24, fontFamily: 'Times-Roman', color: '#022c22', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 2 },
    contactExec: { fontSize: 9, fontFamily: 'Times-Roman', color: '#065f46', flexDirection: 'row', gap: 15 },

    // Modern
    headerModern: { marginBottom: 35, flexDirection: 'row', justifyContent: 'space-between', borderLeftWidth: 4, borderLeftColor: '#2563eb', paddingLeft: 15 },
    nameModern: { fontSize: 28, fontFamily: 'Helvetica-Bold', color: '#0f172a', lineHeight: 1 },
    nameAccentModern: { color: '#2563eb' },
    contactModern: { alignItems: 'flex-end', gap: 2 },
    contactTextModern: { fontSize: 9, color: '#475569', fontFamily: 'Helvetica' },

    // Creative
    headerCreative: { backgroundColor: '#1f2937', padding: 30, marginBottom: 30, flexDirection: 'row', justifyContent: 'space-between', color: '#fff' },
    nameCreative: { fontSize: 24, fontFamily: 'Courier-Bold', letterSpacing: -1, marginBottom: 8 },
    contactCreative: { fontSize: 9, color: '#d1d5db', fontFamily: 'Courier' },
    contentCreative: { paddingHorizontal: 30, fontSize: 10, fontFamily: 'Courier' },

    // Compact
    headerCompact: { borderBottomWidth: 1, borderBottomColor: '#ccc', paddingBottom: 10, marginBottom: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
    nameCompact: { fontSize: 24, fontFamily: 'Helvetica-Bold', marginBottom: 6 },

    // Content
    content: { textAlign: 'justify', fontSize: 11 },
    paragraph: { marginBottom: 12, textIndent: 0 },
    date: { marginBottom: 20 },
    recipientBlock: { marginBottom: 20 },
    subjectLine: { fontWeight: 'bold', marginBottom: 15, textDecoration: 'underline' },
    greeting: { marginBottom: 10 },
    closing: { marginTop: 20, marginBottom: 40 },
    name: { fontWeight: 'bold' }
});

export type CoverLetterTemplateType = 'standard' | 'executive' | 'modern' | 'compact' | 'creative';

interface CoverLetterPdfProps {
    content: string | CoverLetterData;
    resumeData?: ResumeContent | undefined;
    template?: string;
}

const formatDate = (dateStr?: string) => {
    if (!dateStr) return new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    try {
        const date = new Date(dateStr);
        // If invalid date, return original
        if (isNaN(date.getTime())) return dateStr;
        return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', day: 'numeric' }).format(date);
    } catch (e) {
        return dateStr;
    }
};

const RenderBody = ({ content }: { content: string | CoverLetterData }) => {
    if (typeof content === 'string') {
        return <Text style={{ lineHeight: 1.5 }}>{content}</Text>;
    }

    // V2 Structured Content
    return (
        <View>
            <Text style={styles.date}>{formatDate(content.date)}</Text>

            <View style={styles.recipientBlock}>
                {content.companyName && (
                    <Text style={{ fontFamily: 'Helvetica-Bold', marginBottom: 2 }}>{content.companyName}</Text>
                )}
                {content.companyAddressLines?.map((line, i) => (
                    <Text key={i}>{line}</Text>
                ))}
            </View>

            {content.subjectLine && (
                <Text style={styles.subjectLine}>{content.subjectLine}</Text>
            )}

            <Text style={styles.greeting}>{content.greeting}</Text>

            {content.paragraphs.map((para, i) => (
                <Text key={i} style={styles.paragraph}>{para}</Text>
            ))}

            <View style={styles.closing}>
                <Text>{content.closing}</Text>
                <Text style={[styles.name, { marginTop: 30 }]}>{content.name}</Text>
            </View>
        </View>
    );
};

const joinContact = (...parts: Array<string | undefined>) =>
    parts.map((p) => p?.trim()).filter(Boolean).join(' | ');

const StandardCoverLetter = ({ content, data }: { content: string | CoverLetterData, data?: ResumeContent | undefined }) => (
    <Page size="A4" style={styles.page}>
        <View style={styles.headerStd}>
            {data && (
                <>
                    <Text style={styles.nameStd}>{data.profile.firstName} {data.profile.lastName}</Text>
                    {joinContact(data.profile.email, data.profile.phone) && (
                        <Text style={styles.contactStd}>{joinContact(data.profile.email, data.profile.phone)}</Text>
                    )}
                    {data.profile.location && <Text style={styles.contactStd}>{data.profile.location}</Text>}
                </>
            )}
        </View>
        <View style={styles.content}>
            <RenderBody content={content} />
        </View>
    </Page>
);

const ExecutiveCoverLetter = ({ content, data }: { content: string | CoverLetterData, data?: ResumeContent | undefined }) => {
    const contactParts = data ? [data.profile.email, data.profile.phone, data.profile.location].map((p) => p?.trim()).filter(Boolean) : [];
    return (
        <Page size="A4" style={[styles.page, { fontFamily: 'Times-Roman' }]}>
            <View style={styles.headerExec}>
                {data && (
                    <>
                        <Text style={styles.nameExec}>{data.profile.firstName} {data.profile.lastName}</Text>
                        {contactParts.length > 0 && (
                            <View style={styles.contactExec}>
                                {contactParts.map((part, i) => (
                                    <React.Fragment key={i}>
                                        {i > 0 && <Text>|</Text>}
                                        <Text>{part}</Text>
                                    </React.Fragment>
                                ))}
                            </View>
                        )}
                    </>
                )}
            </View>
            <View style={styles.content}>
                <RenderBody content={content} />
            </View>
        </Page>
    );
};

const ModernCoverLetter = ({ content, data }: { content: string | CoverLetterData, data?: ResumeContent | undefined }) => (
    <Page size="A4" style={styles.page}>
        <View style={styles.headerModern}>
            {data && (
                <>
                    <View>
                        <Text style={styles.nameModern}>
                            {data.profile.firstName} <Text style={styles.nameAccentModern}>{data.profile.lastName}</Text>
                        </Text>
                        {data.profile.location && (
                            <Text style={[styles.contactTextModern, { marginTop: 5, fontSize: 10 }]}>{data.profile.location}</Text>
                        )}
                    </View>
                    <View style={styles.contactModern}>
                        {data.profile.email && <Text style={styles.contactTextModern}>{data.profile.email}</Text>}
                        {data.profile.phone && <Text style={styles.contactTextModern}>{data.profile.phone}</Text>}
                        {data.profile.linkedin && <Text style={styles.contactTextModern}>{data.profile.linkedin}</Text>}
                    </View>
                </>
            )}
        </View>
        <View style={styles.content}>
            <RenderBody content={content} />
        </View>
    </Page>
);

const CompactCoverLetter = ({ content, data }: { content: string | CoverLetterData, data?: ResumeContent | undefined }) => (
    <Page size="A4" style={[styles.page, { padding: 30 }]}>
        <View style={styles.headerCompact}>
            {data && (
                <>
                    <View>
                        <Text style={styles.nameCompact}>
                            {data.profile.firstName} {data.profile.lastName}
                        </Text>
                        {data.profile.location && <Text style={{ fontSize: 9, color: '#666' }}>{data.profile.location}</Text>}
                    </View>
                    <View style={{ alignItems: 'flex-end', justifyContent: 'flex-end' }}>
                        {joinContact(data.profile.email, data.profile.phone) && (
                            <Text style={{ fontSize: 9, color: '#444' }}>{joinContact(data.profile.email, data.profile.phone)}</Text>
                        )}
                    </View>
                </>
            )}
        </View>
        <View style={[styles.content, { fontSize: 10, lineHeight: 1.5 }]}>
            <RenderBody content={content} />
        </View>
    </Page>
);

const CreativeCoverLetter = ({ content, data }: { content: string | CoverLetterData, data?: ResumeContent | undefined }) => (
    <Page size="A4" style={[styles.page, { padding: 0, fontFamily: 'Courier' }]}>
        <View style={styles.headerCreative}>
            {data && (
                <>
                    <View>
                        <Text style={styles.nameCreative}>{data.profile.firstName} {data.profile.lastName}</Text>
                        {data.profile.title && (
                            <Text style={{ fontSize: 10, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: 2 }}>{data.profile.title}</Text>
                        )}
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 4 }}>
                        {data.profile.email && <Text style={styles.contactCreative}>{data.profile.email}</Text>}
                        {data.profile.phone && <Text style={styles.contactCreative}>{data.profile.phone}</Text>}
                        {data.profile.website && <Text style={styles.contactCreative}>{data.profile.website}</Text>}
                    </View>
                </>
            )}
        </View>
        <View style={styles.contentCreative}>
            <RenderBody content={content} />
        </View>
    </Page>
);

export const CoverLetterPdf = ({ content, resumeData, template = 'standard' }: CoverLetterPdfProps) => (
    <Document>
        {template === 'executive' ? (
            <ExecutiveCoverLetter content={content} data={resumeData} />
        ) : template === 'modern' ? (
            <ModernCoverLetter content={content} data={resumeData} />
        ) : template === 'creative' ? (
            <CreativeCoverLetter content={content} data={resumeData} />
        ) : template === 'compact' ? (
            <CompactCoverLetter content={content} data={resumeData} />
        ) : (
            <StandardCoverLetter content={content} data={resumeData} />
        )}
    </Document>
);
