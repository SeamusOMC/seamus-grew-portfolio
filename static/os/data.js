/**
 * Everything shown on the monitor comes from this file.
 *
 * To add something, copy an existing entry in the list you want to extend
 * and change the text. Nothing else needs to be edited.
 */
window.PORTFOLIO = {
    name: 'Séamus Grew',
    title: 'Software Engineer',
    tagline: 'Software engineer at LoweConex',

    profile: [
        'Software engineer at LoweConex, building Java and Spring Boot services and the API test automation behind them.',
        'Outside work I build and deploy my own web applications, including a booking and payments platform for a coach-hire business and this 3D portfolio, hosted on Cloudflare Workers.',
    ],

    // Short facts shown beside the profile
    highlights: [
        { label: 'Currently', value: 'Software Engineer at LoweConex' },
        { label: 'Previously', value: 'PwC Flying Start Technology Internship' },
        { label: 'Degree', value: "Software Engineering with Digital Technology Partnership, Queen's University Belfast (2:1)" },
    ],

    contact: {
        // Shown in place of an email address and phone number
        note: 'For safety and privacy reasons, my email address and phone number are available on request through LinkedIn.',
        // File in this folder offered as a download
        cv: 'Seamus_Grew_CV.pdf',
        links: [
            { label: 'LinkedIn', url: 'https://www.linkedin.com/in/seamus-grew-ab8623242' },
            // { label: 'GitHub', url: 'https://github.com/your-username' },
        ],
    },

    experience: [
        {
            role: 'Software Engineer',
            company: 'LoweConex · Conex OS building data platform: over 196,000 devices across nearly 8,000 sites',
            dates: 'October 2025 – Present',
            points: [
                "Took a new API test suite to 77% coverage of a core service's 167 endpoints, exposing two backend defects and fixing a retry filter that hid real server errors in test reports",
                'Delivered logic that instantly reopens a third-party work order closed while its alarm is still active, and owned its end-to-end test epic, run against a faked webhook',
                'Built the country and region data model behind a new access-control service: schema migration, entities, eight admin endpoints and a sync endpoint',
                "Provisioned a dedicated service account on 516 of a retail customer's 575 site controllers by script after a three-controller pilot, cataloguing every failure by cause",
                'Diagnosed that a “UI only” ticket needed a backend API change, and delivered both',
                "Wrote the platform's onboarding guide unprompted, mapping every service, data flow, message topic and environment",
            ],
        },
        {
            role: 'Software Engineer Intern',
            company: 'PwC (Flying Start Technology Internship)',
            dates: '2021 – 2025',
            points: [
                'Built internal software, including AI applications, in Agile Scrum teams and presented progress to senior stakeholders',
                'Year Representative and Social Committee chair',
            ],
        },
    ],

    // Optional per project: link: 'https://...'
    projects: [
        {
            name: 'Booking platform for a limited company',
            description:
                'Coach-trip booking with deposit and balance payments through Stripe Checkout. A PostgreSQL function locks the trip while reserving places, so simultaneous buyers cannot oversell, and integration tests prove it. Payments are confirmed only by signature-verified Stripe webhooks, with automatic refunds if a payment arrives twice or after its places have gone. Staff get a back office with role-based access enforced by row-level security.',
            tech: ['Next.js', 'TypeScript', 'PostgreSQL', 'Supabase', 'Stripe', 'Playwright'],
        },
        {
            name: 'Interactive 3D portfolio',
            description:
                "You're looking at it: a three.js model of my desk whose monitor runs this desktop. I extended an open-source three.js portfolio (MIT licence) with my own 3D models, desktop interface and controls, and deployed it on Cloudflare Workers.",
            tech: ['three.js', 'TypeScript', 'React', 'Cloudflare Workers'],
        },
    ],

    skills: [
        { group: 'Languages', items: ['Java', 'TypeScript', 'JavaScript', 'SQL', 'Python', 'C#'] },
        {
            group: 'Backend and data',
            items: ['Spring Boot', 'JPA', 'Flyway', 'REST', 'OpenAPI', 'PostgreSQL', 'Timescale', 'Redis', 'Kafka', 'Supabase', 'Spring AI (prototype)'],
        },
        { group: 'Frontend', items: ['React', 'Next.js', 'Tailwind CSS', 'AG Grid', 'three.js'] },
        { group: 'Testing', items: ['RestAssured', 'Allure', 'Playwright', 'Vitest', 'pgTAP', 'Bruno'] },
        {
            group: 'Delivery and platform',
            items: ['Docker', 'Kubernetes', 'ArgoCD', 'Cloudflare Workers', 'GitHub Actions', 'Bitbucket', 'Git', 'Keycloak', 'LaunchDarkly', 'Stripe'],
        },
    ],

    education: [
        { category: 'Degree', qualification: "Software Engineering with Digital Technology Partnership, Queen's University Belfast", result: '2:1 (Second Class Upper)' },
        { category: 'A-Level', qualification: 'System Software Development', result: 'A' },
        { category: 'A-Level', qualification: 'Mathematics', result: 'B' },
        { category: 'A-Level', qualification: 'Physics', result: 'B' },
        { category: 'AS Level', qualification: 'Irish', result: 'A' },
        { category: 'Additional', qualification: 'Fáinne Óir – Coláiste Mhuire', result: 'A' },
    ],

    leadership: [
        'Took part in the 2026 Belfast City Marathon in aid of Air Ambulance NI.',
        'Raised £2,000 for School Aid Romania through fundraising I organised, then volunteered on site.',
        'Volunteer IT support for a local youth outreach organisation.',
        'Youth football coach, having captained teams from youth to senior level.',
    ],

    interests: [
        'Organised sports (team & individual)',
        'Software Development',
        'Artificial Intelligence',
        'Raspberry Pi projects',
        'PC Building',
    ],

    // What anyone nosy enough to open the .env file on the desktop finds
    envFile: [
        '# Oi! What are you searching for?',
        '# Nothing to see here. Nice try though.',

    ],

    // The "My Setup" window appears once this list has entries, for example:
    //   { part: 'Monitor', detail: 'AOC ...' },
    //   { part: 'GPU', detail: '...' },
    setup: [],
};
