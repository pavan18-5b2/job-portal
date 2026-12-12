
const SKILLS = [
    'Java', 'Python', 'SQL', 'JavaScript',
    'TypeScript', 'React', 'Node.js',
    'Express', 'MongoDB', 'HTML', 'CSS',
    'Git', 'GitHub', 'Docker', 'AWS',
    'Azure', 'MySQL', 'PostgreSQL',
    'REST API', 'Spring Boot', 'C++',
    'Machine Learning', 'Data Analysis',
    'Power BI', 'Excel', 'TensorFlow',
    'PyTorch', 'FastAPI', 'Linux',
    'Testing', 'Agile', 'Communication',
    'Leadership', 'Problem Solving'
]

export const scoreResumeText = (resumeText, pageCount = 1) => {

    const text = String(resumeText || '')
    const lowerText = text.toLowerCase()

    const words = text.trim().split(/\s+/).filter(Boolean)
    const wordCount = words.length

    if (wordCount < 40) {
        const error = new Error(
            'Not enough readable text. Please upload a text-based PDF resume.'
        )
        error.status = 422
        throw error
    }

    const hasEmail =
        /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(text)

    const hasPhone =
        /(?:\+?\d[\d\s().-]{8,}\d)/.test(text)

    const hasProfile =
        /linkedin\.com|github\.com|portfolio/i.test(text)

    const headings = text
        .split(/\r?\n/)
        .map(line => line.trim().toLowerCase())

    const hasSection = (names) =>
        headings.some(line =>
            names.some(name =>
                line === name || line === `${name}:`
            )
        )

    const sections = {
        skills: hasSection([
            'skills', 'technical skills', 'technologies'
        ]),
        education: hasSection([
            'education', 'academic qualifications'
        ]),
        experience: hasSection([
            'experience', 'work experience',
            'internship', 'internships',
            'professional experience'
        ]),
        projects: hasSection([
            'projects', 'academic projects',
            'personal projects'
        ])
    }

    const matchedSkills = SKILLS.filter(skill => {
        const escaped = skill.replace(
            /[.*+?^${}()|[\]\\]/g,
            '\\$&'
        )

        const pattern = new RegExp(
            `(^|[^a-z0-9])${escaped}(?=$|[^a-z0-9])`,
            'i'
        )

        return pattern.test(lowerText)
    })

    const actionVerbs =
        /\b(built|developed|designed|implemented|created|improved|optimized|deployed|automated|analyzed|managed|led)\b/gi

    const actions = (text.match(actionVerbs) || []).length

    const metrics =
        /\b\d+(?:\.\d+)?\s*(?:%|users?|projects?|records?|hours?|days?|customers?|features?)\b/gi

    const metricCount = (text.match(metrics) || []).length

    const bullets = text
        .split(/\r?\n/)
        .filter(line =>
            /^\s*(?:[-•●▪*]|\d+[.)])\s+/.test(line)
        ).length

    const contactScore =
        (hasEmail ? 10 : 0) +
        (hasPhone ? 6 : 0) +
        (hasProfile ? 4 : 0)

    const sectionScore =
        (sections.skills ? 6 : 0) +
        (sections.education ? 6 : 0) +
        (sections.experience || sections.projects ? 7 : 0) +
        (sections.projects ? 6 : 0)

    const skillsScore =
        (sections.skills ? 8 : 0) +
        Math.min(12, matchedSkills.length * 2)

    const impactScore =
        (actions >= 3 ? 10 : actions >= 1 ? 5 : 0) +
        (metricCount >= 2 ? 10 : metricCount >= 1 ? 5 : 0)

    const readabilityScore =
        (wordCount >= 200 && wordCount <= 1100 ? 5 : 0) +
        (bullets >= 2 ? 5 : 0) +
        (pageCount >= 1 && pageCount <= 2 ? 5 : 0)

    const breakdown = [
        {
            label: 'Contact Information',
            score: contactScore,
            max: 20
        },
        {
            label: 'Resume Sections',
            score: sectionScore,
            max: 25
        },
        {
            label: 'Skills and Keywords',
            score: skillsScore,
            max: 20
        },
        {
            label: 'Achievements and Impact',
            score: impactScore,
            max: 20
        },
        {
            label: 'Length and Readability',
            score: readabilityScore,
            max: 15
        }
    ]

    const score = breakdown.reduce(
        (total, item) => total + item.score,
        0
    )

    const suggestions = []

    if (!hasEmail)
        suggestions.push('Add a professional email address.')

    if (!hasPhone)
        suggestions.push('Add your contact number.')

    if (!hasProfile)
        suggestions.push('Include LinkedIn or GitHub profile links.')

    if (!sections.skills)
        suggestions.push('Add a Technical Skills section.')

    if (!sections.education)
        suggestions.push('Add an Education section.')

    if (!sections.experience && !sections.projects)
        suggestions.push('Add Projects or Experience.')

    if (matchedSkills.length < 3)
        suggestions.push('Include relevant technical skills you actually know.')

    if (actions < 3)
        suggestions.push('Use action verbs such as Developed or Implemented.')

    if (metricCount < 2)
        suggestions.push('Include measurable achievements where possible.')

    if (bullets < 2)
        suggestions.push('Use bullet points to improve readability.')

    if (wordCount > 1100 || pageCount > 2)
        suggestions.push('Consider shortening your resume.')

    return {
        score,
        grade:
            score >= 85 ? 'Strong' :
            score >= 70 ? 'Good' :
            score >= 50 ? 'Fair' :
            'Needs Improvement',

        breakdown,
        matchedSkills,
        suggestions: suggestions.length
            ? suggestions
            : ['Good resume structure. Tailor it to each job.'],

        wordCount,
        pages: pageCount,

        note: 'Estimated rule-based resume quality score, not an official ATS score.'
    }
}
