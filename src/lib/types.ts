export type Json =
    | string
    | number
    | boolean
    | null
    | { [key: string]: Json | undefined }
    | Json[]

// --- Resume Data Model (v2) ---

export interface ResumeProfile {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    location?: string;
    linkedin?: string;
    website?: string;
    title?: string;
    summary?: string;
}

// --- Database Models ---

export interface DbProfile {
    id: string;
    email: string;
    generation_count: number;
    generations_remaining: number;
    stripe_customer_id?: string;
    // Legacy fields kept optional during migration.
    credits?: number;
    tier?: string;
    is_pro?: boolean;
    is_lifetime?: boolean;
    last_reset_date?: string; // ISO String (legacy)
}

export interface ResumeExperience {
    role: string;
    company: string;
    location?: string;
    startDate?: string;
    endDate?: string;
    bullets: string[];
}

export interface ResumeEducation {
    institution: string;
    degree?: string;
    location?: string;
    startDate?: string;
    endDate?: string;
    details?: string[];
}

export interface ResumeProject {
    name: string;
    description: string;
    bullets?: string[];
    url?: string;
}

export interface ResumeSectionItem {
    heading: string;
    meta?: string;
    text?: string;
    bullets?: string[];
    url?: string;
}

export interface ResumeAdditionalSection {
    title: string;
    subtitle?: string;
    note?: string;
    items: ResumeSectionItem[];
}

// STRICT Resume Data Structure
export interface ResumeData {
    profile: ResumeProfile;
    experience: ResumeExperience[];
    education?: ResumeEducation[];
    projects?: ResumeProject[];
    additionalSections?: ResumeAdditionalSection[];
    skills?: string[]; // Flat list preferred for ATS
    coreCompetencies?: string[]; // Optional secondary cluster
    certifications?: string[];
    languages?: string[];
    sectionTitles?: {
        experience?: string;
        education?: string;
        projects?: string;
        skills?: string;
    };
}

// Alias for backward compatibility if needed, or to match the "ResumeContent" name used in other files
export type ResumeContent = ResumeData;

// --- Cover Letter Data Model (v2) ---

export interface CoverLetterData {
    name: string;
    title?: string;
    email: string;
    phone?: string;
    location?: string;
    date?: string;

    // Recipient Info
    companyName?: string;
    companyAddressLines?: string[]; // e.g. ["Hiring Manager", "Acme Corp", "San Francisco, CA"]

    // Content
    subjectLine?: string;
    greeting?: string;
    paragraphs: string[]; // Strict paragraph array for layout control
    closing?: string; // e.g. "Sincerely,"
}

export interface GeneratedApplication {
    content: ResumeData;
    coverLetter: CoverLetterData;
    jobTitle: string;
    companyName: string;
    original_resume_text?: string;
    analysis: {
        improvements: string[];
        keywordsMatched: string[];
        atsScore: number;
        // NEW: Advanced Role Alignment
        mapped_skills?: { skill: string; location_in_resume: string }[];
        gap_analysis?: {
            missing_from_resume: string[];
            inferred_from_context: string[];
        };
        phrase_changes?: {
            original: string;
            new: string;
            reason: string;
        }[];
        honesty_warnings?: string[];
    };
}
