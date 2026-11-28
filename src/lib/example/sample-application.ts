import type { GeneratedApplication } from '@/lib/types';

/**
 * Static sample for the public /example page: what one generation returns, for a
 * fictional candidate applying to a fictional company. No API call, no login.
 *
 * Everyone and everything here is made up (example.com email, 555 phone number,
 * invented companies and school). It has the same shape as a real /api/create
 * response and is checked against GenerateResponseSchema in a unit test.
 */

export const SAMPLE_JOB_DESCRIPTION = `Senior Frontend Engineer, Brightwater Labs (Remote, US)

Brightwater Labs builds scheduling software for community health clinics. We're looking for a senior frontend engineer to own our patient-facing web app.

What you'll do
- Build and maintain features in React and TypeScript (Next.js).
- Improve performance and accessibility (WCAG 2.1 AA) across the app.
- Work with design on a shared component library.
- Mentor two mid-level engineers and review their code.
- Partner with backend engineers on GraphQL APIs.

What we're looking for
- 5+ years building production web apps, 3+ with React.
- Strong TypeScript.
- Experience measuring and improving Core Web Vitals.
- Accessibility experience.
- Nice to have: GraphQL, healthcare or other regulated domains, AWS.`;

export const SAMPLE_ORIGINAL_RESUME = `JORDAN ELLIS
Portland, OR | jordan.ellis@example.com | (555) 010-4477

EXPERIENCE
Frontend Developer, Tidewell Logistics (Mar 2021 - Present)
- Worked on the shipment tracking dashboard (React, TypeScript)
- Helped move the app from Create React App to Next.js
- Made pages load faster
- Built shared components with the design team
- Onboarded new hires on the frontend codebase

Web Developer, Harbor & Pine Outfitters (Jun 2018 - Feb 2021)
- Maintained the online store (JavaScript, jQuery, later React)
- Fixed accessibility issues found in an audit
- Wrote unit tests with Jest

EDUCATION
B.S. Computer Science, Lakeshore State University (2014 - 2018)

SKILLS
JavaScript, TypeScript, React, Next.js, HTML, CSS, Jest, Git, REST APIs, Figma`;

export const SAMPLE_APPLICATION: GeneratedApplication = {
  jobTitle: 'Senior Frontend Engineer',
  companyName: 'Brightwater Labs',
  original_resume_text: SAMPLE_ORIGINAL_RESUME,
  content: {
    profile: {
      firstName: 'Jordan',
      lastName: 'Ellis',
      email: 'jordan.ellis@example.com',
      phone: '(555) 010-4477',
      location: 'Portland, OR',
      linkedin: '',
      website: '',
      title: 'Frontend Engineer',
      summary:
        'Frontend engineer with 8 years of experience building production web apps, including 5 years with React and TypeScript. Led day-to-day work on a logistics tracking dashboard, contributed to its migration to Next.js, and improved page load times. Hands-on with accessibility fixes, shared component libraries and onboarding new engineers.',
    },
    experience: [
      {
        role: 'Frontend Developer',
        company: 'Tidewell Logistics',
        location: '',
        startDate: 'Mar 2021',
        endDate: 'Present',
        bullets: [
          'Develop and maintain the shipment tracking dashboard in React and TypeScript, used daily by operations teams.',
          'Contributed to migrating the app from Create React App to Next.js, including routing and build configuration.',
          'Improved page load performance across the dashboard by profiling slow views and reducing bundle size.',
          'Built reusable UI components with the design team, forming the basis of a shared component library.',
          'Onboarded new engineers to the frontend codebase through pairing and code walkthroughs.',
        ],
      },
      {
        role: 'Web Developer',
        company: 'Harbor & Pine Outfitters',
        location: '',
        startDate: 'Jun 2018',
        endDate: 'Feb 2021',
        bullets: [
          'Maintained the e-commerce storefront in JavaScript and jQuery, then helped introduce React for new features.',
          'Resolved accessibility issues identified in an external audit, improving keyboard navigation and screen-reader support.',
          'Wrote unit tests with Jest for checkout and cart logic.',
        ],
      },
    ],
    education: [
      {
        institution: 'Lakeshore State University',
        degree: 'B.S. Computer Science',
        location: '',
        startDate: '2014',
        endDate: '2018',
        details: [],
      },
    ],
    projects: [],
    skills: ['TypeScript', 'JavaScript', 'React', 'Next.js', 'HTML', 'CSS', 'Jest', 'Git', 'REST APIs', 'Figma'],
    coreCompetencies: ['Web performance', 'Accessibility', 'Component libraries', 'Onboarding and mentoring'],
    certifications: [],
    languages: [],
    sectionTitles: { experience: 'Experience', education: 'Education', skills: 'Skills' },
  },
  coverLetter: {
    name: 'Jordan Ellis',
    title: 'Frontend Engineer',
    email: 'jordan.ellis@example.com',
    phone: '(555) 010-4477',
    location: 'Portland, OR',
    date: 'November 26, 2026',
    companyName: 'Brightwater Labs',
    subjectLine: 'Application for Senior Frontend Engineer',
    greeting: 'Dear Brightwater Labs hiring team,',
    paragraphs: [
      "I'm applying for the Senior Frontend Engineer role at Brightwater Labs. Building software that helps community clinics run smoothly is the kind of work I want to do next, and my last eight years of web development work line up closely with what you describe.",
      'At Tidewell Logistics I maintain a shipment tracking dashboard that operations teams use all day. I contributed to its move from Create React App to Next.js, improved load times on our slowest views, and built shared components with our designers that the team now reuses across the app.',
      "Accessibility matters for a patient-facing product. At Harbor & Pine Outfitters I fixed the issues an external audit found in our storefront, from keyboard traps to missing labels. I haven't worked with GraphQL or in healthcare yet, and I'd be glad to learn both with your backend team.",
      "I've also enjoyed helping new engineers find their way around our codebase, and I'd welcome the chance to mentor more formally. Thank you for your time; I'd be happy to talk about how I could help.",
    ],
    closing: 'Best regards,',
  },
  analysis: {
    atsScore: 74,
    keywordsMatched: ['React', 'TypeScript', 'Next.js', 'Accessibility', 'Performance', 'Component library', 'Mentoring'],
    improvements: [
      'Rewrote vague bullets ("Made pages load faster") as specific outcomes without inventing numbers.',
      'Moved React, TypeScript and Next.js to the front of the summary and skills to match the job.',
      'Framed onboarding work as mentoring, which the job asks for, without claiming a lead title.',
      'Grouped accessibility and performance work under core competencies.',
    ],
    mapped_skills: [
      { skill: 'React', location_in_resume: 'Experience: Frontend Developer, Tidewell Logistics' },
      { skill: 'TypeScript', location_in_resume: 'Experience: Frontend Developer, Tidewell Logistics' },
      { skill: 'Next.js', location_in_resume: 'Experience: Next.js migration' },
      { skill: 'Accessibility', location_in_resume: 'Experience: Web Developer, Harbor & Pine Outfitters' },
      { skill: 'Component library', location_in_resume: 'Experience: shared components with design' },
    ],
    gap_analysis: {
      missing_from_resume: ['GraphQL', 'WCAG 2.1 AA (named standard)', 'Core Web Vitals (named metrics)', 'Healthcare domain', 'AWS'],
      inferred_from_context: ['Code review', 'Cross-functional work with design'],
    },
    phrase_changes: [
      {
        original: 'Made pages load faster',
        new: 'Improved page load performance across the dashboard by profiling slow views and reducing bundle size.',
        reason: 'Specific about how, without a made-up percentage',
      },
      {
        original: 'Helped move the app from Create React App to Next.js',
        new: 'Contributed to migrating the app from Create React App to Next.js, including routing and build configuration.',
        reason: 'Keeps "contributed", since the original says "helped", not "led"',
      },
      {
        original: 'Onboarded new hires on the frontend codebase',
        new: 'Onboarded new engineers to the frontend codebase through pairing and code walkthroughs.',
        reason: 'Shows the mentoring the job asks for',
      },
    ],
    honesty_warnings: [
      'The original resume doesn\'t say how much faster pages got, so no percentage was added. If you measured it (for example with Lighthouse or Core Web Vitals), add the real number yourself.',
      '"Profiling slow views and reducing bundle size" describes how the speed-up was likely achieved. Check that it matches what you actually did before sending.',
      'GraphQL, AWS and healthcare experience are in the job description but not in your resume, so they were left out. The cover letter says so openly.',
      '"5 years with React" assumes React was used from 2021 at Tidewell plus part of the Harbor & Pine years. Adjust it if that\'s not accurate.',
    ],
  },
};
