export const DESIGN = {
    PAGE: {
        WIDTH: 595, // A4 pt
        HEIGHT: 842, // A4 pt
        MARGINS: 36, // 0.5 inch
    },
    COLORS: {
        bg: '#FFFFFF',
        text: '#111827', // gray-900
        muted: '#4B5563', // gray-600
        border: '#E5E7EB', // gray-200
        primary: '#059669', // Emerald 600
        primarySoft: '#D1FAE5', // Emerald 100
        accentDark: '#0F172A', // Slate 900
        white: '#FFFFFF',
    },
    TYPOGRAPHY: {
        SIZES: {
            name: 20, // 18-22
            section: 11, // 11-12
            subheading: 10, // 10-11
            body: 9, // 9-10
            meta: 9, // 8-9
        },
        LINE_HEIGHT: {
            header: 1.2,
            body: 1.4,
        },
        WEIGHTS: {
            bold: 'Helvetica-Bold', // simplified for standard PDF fonts
            regular: 'Helvetica',
        },
        SPACING: {
            letterSpacingSection: 0.5,
        }
    },
    SPACING: {
        XS: 4,
        S: 8,
        M: 12,
        L: 16,
        XL: 24,
        XXL: 32,
    }
} as const;
