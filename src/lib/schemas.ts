import { z } from 'zod';

// --- Resume Schemas ---

export const ResumeProfileSchema = z.object({
    firstName: z.string(),
    lastName: z.string(),
    email: z.string(),
    phone: z.string().optional(),
    location: z.string().optional(),
    linkedin: z.string().optional(),
    website: z.string().optional(),
    title: z.string().optional(),
    summary: z.string().optional(),
});

export const ResumeExperienceSchema = z.object({
    role: z.string(),
    company: z.string(),
    location: z.string().optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    bullets: z.array(z.string()),
});

export const ResumeEducationSchema = z.object({
    institution: z.string(),
    degree: z.string().optional(),
    location: z.string().optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    details: z.array(z.string()).optional(),
});

export const ResumeProjectSchema = z.object({
    name: z.string(),
    description: z.string(),
    bullets: z.array(z.string()).optional(),
    url: z.string().optional(),
});

export const ResumeSectionItemSchema = z.object({
    heading: z.string(),
    meta: z.string().optional(),
    text: z.string().optional(),
    bullets: z.array(z.string()).optional(),
    url: z.string().optional(),
});

export const ResumeAdditionalSectionSchema = z.object({
    title: z.string(),
    subtitle: z.string().optional(),
    note: z.string().optional(),
    items: z.array(ResumeSectionItemSchema),
});

export const ResumeDataSchema = z.object({
    profile: ResumeProfileSchema,
    experience: z.array(ResumeExperienceSchema),
    education: z.array(ResumeEducationSchema).optional(),
    projects: z.array(ResumeProjectSchema).optional(),
    additionalSections: z.array(ResumeAdditionalSectionSchema).optional(),
    skills: z.array(z.string()).optional(),
    coreCompetencies: z.array(z.string()).optional(),
    certifications: z.array(z.string()).optional(),
    languages: z.array(z.string()).optional(),
    sectionTitles: z.object({
        experience: z.string().optional(),
        education: z.string().optional(),
        projects: z.string().optional(),
        skills: z.string().optional(),
    }).optional(),
});

// --- Cover Letter Schemas ---

export const CoverLetterDataSchema = z.object({
    name: z.string(),
    title: z.string().optional(),
    email: z.string(),
    phone: z.string().optional(),
    location: z.string().optional(),
    date: z.string().optional(),
    companyName: z.string().optional(),
    companyAddressLines: z.array(z.string()).optional(),
    subjectLine: z.string().optional(),
    greeting: z.string().optional(),
    paragraphs: z.array(z.string()),
    closing: z.string().optional(),
});

// --- Main Generation Schema ---

export const GenerateResponseSchema = z.object({
    content: ResumeDataSchema,
    coverLetter: CoverLetterDataSchema,
    jobTitle: z.string(),
    companyName: z.string(),
    analysis: z.object({
        improvements: z.array(z.string()),
        keywordsMatched: z.array(z.string()),
        atsScore: z.number(),
        // NEW: Advanced Role Alignment
        mapped_skills: z.array(z.object({
            skill: z.string(),
            location_in_resume: z.string().describe("Where this skill appears, e.g. 'Experience: Senior Dev Role'")
        })).optional().describe("Skills from JD successfully mapped to Resume content"),
        gap_analysis: z.object({
            missing_from_resume: z.array(z.string()),
            inferred_from_context: z.array(z.string())
        }).optional().describe("Skills missing or inferred"),
        phrase_changes: z.array(z.object({
            original: z.string(),
            new: z.string(),
            reason: z.string()
        })).optional(),
        honesty_warnings: z.array(z.string()).optional().describe("Warnings about skills/claims added by AI that were not in the original resume")
    }),
});

export const MatchAnalysisSchema = z.object({
    score: z.number().min(0).max(100),
    reason: z.string().describe("A concise explanation of why this resume matches or fails to match the job."),
    isMatch: z.boolean().describe("True if score > 50"),
    missingCriticalSkills: z.array(z.string()).describe("Top 3-5 hard skills required by JD but missing in Resume")
});
