export const SKILL_ASSESSMENT_FORMULA =
  'Readiness Score = round((Earned Weighted Points / Total Role Points) * 100). ' +
  'Core skills carry weight 2 (target level 4/5) and Supporting skills carry weight 1 (target level 3/5). ' +
  'Each skill contributes min(1, yourLevel / targetLevel) * weight.';

const core = (skill) => ({ skill, tier: 'Core', weight: 2, targetLevel: 4 });
const support = (skill) => ({ skill, tier: 'Supporting', weight: 1, targetLevel: 3 });
const role = (roleId, title, domain, summary, skills) => ({
  roleId,
  title,
  domain,
  summary,
  skills,
  formulaExplanation: SKILL_ASSESSMENT_FORMULA,
});

export const SKILL_ROLE_DEFINITIONS = [
  role(
    'java-backend',
    'Java Backend Developer',
    'Software Development',
    'Designs scalable REST APIs, database schemas, and secure microservices using Java and Spring Boot.',
    [
      core('Java'),
      core('Spring Boot'),
      core('SQL'),
      core('PostgreSQL'),
      core('REST APIs'),
      support('Docker'),
      support('Git'),
      support('JUnit'),
    ]
  ),
  role(
    'fullstack-web',
    'Full-Stack Web Developer',
    'Web Development',
    'Builds responsive frontend interfaces and backend APIs with end-to-end data persistence.',
    [
      core('React'),
      core('JavaScript'),
      core('HTML'),
      core('CSS'),
      core('REST APIs'),
      support('SQL'),
      support('Git'),
      support('Docker'),
    ]
  ),
  role(
    'ai-ml-engineer',
    'AI & Machine Learning Engineer',
    'Artificial Intelligence and Machine Learning',
    'Trains, evaluates, and deploys machine learning models and applied AI workflows.',
    [
      core('Python'),
      core('Machine Learning'),
      core('PyTorch'),
      core('Linear Algebra'),
      support('SQL'),
      support('Docker'),
      support('REST APIs'),
      support('Git'),
    ]
  ),
  role(
    'data-scientist',
    'Data Scientist',
    'Data Science',
    'Extracts insights from structured and unstructured datasets using statistical modeling and experimentation.',
    [
      core('Python'),
      core('SQL'),
      core('Statistics'),
      core('Pandas'),
      support('Data Visualization'),
      support('Machine Learning'),
      support('Git'),
    ]
  ),
  role(
    'cloud-devops',
    'Cloud & DevOps Engineer',
    'Cloud Computing and DevOps',
    'Automates CI/CD pipelines, container orchestration, infrastructure provisioning, and observability.',
    [
      core('Linux'),
      core('Docker'),
      core('CI/CD'),
      core('Cloud Architecture'),
      support('Networking'),
      support('Kubernetes'),
      support('Git'),
      support('Python'),
    ]
  ),
  role(
    'cybersecurity',
    'Cybersecurity Analyst',
    'Cybersecurity',
    'Protects applications and infrastructure through vulnerability analysis, threat modeling, and secure controls.',
    [
      core('OWASP'),
      core('Networking'),
      core('Linux'),
      core('Authentication & IAM'),
      support('Python'),
      support('Cloud Security'),
      support('SQL'),
    ]
  ),
  role(
    'ui-ux-designer',
    'UI/UX Designer',
    'UI/UX Design',
    'Designs intuitive, accessible user flows, wireframes, design systems, and interactive prototypes.',
    [
      core('Figma'),
      core('UI Design'),
      core('UX Research'),
      core('Design Systems'),
      support('Prototyping'),
      support('Accessibility'),
      support('HTML'),
    ]
  ),
  role(
    'robotics-embedded',
    'Robotics & Embedded Engineer',
    'Robotics and Electronics',
    'Develops microcontroller firmware, sensor drivers, and real-time hardware-software systems.',
    [
      core('C'),
      core('C++'),
      core('Embedded Systems'),
      core('RTOS'),
      support('Python'),
      support('Linux'),
      support('Git'),
    ]
  ),
  role(
    'business-analyst',
    'Product & Business Analyst',
    'Business and Marketing',
    'Connects product metrics, user funnels, and market research to drive measurable business decisions.',
    [
      core('SQL'),
      core('Analytics'),
      core('Product Strategy'),
      core('Excel'),
      support('Data Visualization'),
      support('Communication'),
      support('A/B Testing'),
    ]
  ),
];

export function calculateSkillAssessment(targetRole, rawRatings = {}) {
  const roleKey = String(targetRole || '').trim().toLowerCase();
  const roleDefinition = SKILL_ROLE_DEFINITIONS.find(
    (item) =>
      item.roleId.toLowerCase() === roleKey ||
      item.title.toLowerCase() === roleKey
  );
  if (!roleDefinition) {
    throw new Error(`Unknown target career role: ${targetRole}`);
  }

  const normalizedRatings = new Map(
    Object.entries(rawRatings).map(([skill, level]) => [
      skill.trim().toLowerCase(),
      Math.max(0, Math.min(5, Number(level) || 0)),
    ])
  );
  const skillRatings = {};
  const matchedSkills = [];
  const missingSkills = [];
  const gaps = [];
  let totalWeight = 0;
  let earnedWeight = 0;

  roleDefinition.skills.forEach((requirement) => {
    const level = normalizedRatings.get(requirement.skill.toLowerCase()) || 0;
    const ratio = Math.min(1, level / requirement.targetLevel);
    skillRatings[requirement.skill] = level;
    totalWeight += requirement.weight;
    earnedWeight += ratio * requirement.weight;

    if (level >= requirement.targetLevel) {
      matchedSkills.push(requirement.skill);
    } else {
      if (level === 0) missingSkills.push(requirement.skill);
      gaps.push({
        skill: requirement.skill,
        impact: (1 - ratio) * requirement.weight,
      });
    }
  });

  const recommendedSkills = gaps
    .sort((left, right) => right.impact - left.impact)
    .map((gap) => gap.skill);
  const focusSkills = recommendedSkills.length
    ? recommendedSkills.slice(0, 4)
    : roleDefinition.skills.slice(0, 3).map((item) => item.skill);
  const primarySkills = focusSkills.slice(0, 2);
  const secondarySkills = focusSkills.length > 2 ? focusSkills.slice(2) : focusSkills;

  return {
    targetRole: roleDefinition.title,
    skillRatings,
    readinessScore: totalWeight ? Math.round((earnedWeight / totalWeight) * 100) : 0,
    matchedSkills,
    missingSkills,
    recommendedSkills,
    projectSuggestions: [
      {
        title: `${roleDefinition.title} Capstone Service`,
        description:
          `Build and document an end-to-end portfolio project targeting ${primarySkills.join(' and ')} ` +
          'with automated tests and a clear architecture README.',
        skillsCovered: primarySkills,
      },
      {
        title: 'Production Readiness & Verification Lab',
        description:
          `Create a focused engineering lab exercising ${secondarySkills.join(' and ')} ` +
          'with measurable benchmarks and error-handling cases.',
        skillsCovered: secondarySkills,
      },
    ],
    formulaExplanation: SKILL_ASSESSMENT_FORMULA,
    createdAt: new Date().toISOString(),
  };
}
