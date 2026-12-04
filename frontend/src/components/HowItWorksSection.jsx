import { UserPlus, SlidersHorizontal, FileCheck2, Rocket } from 'lucide-react';

const STEPS = [
  {
    step: '01',
    icon: UserPlus,
    title: 'Register & Onboard',
    description:
      'Create a secure account, add your education, current skills, preferred work mode, and target domains.',
  },
  {
    step: '02',
    icon: SlidersHorizontal,
    title: 'Discover Matched Roles',
    description:
      'Switch effortlessly between internships and jobs, filter by domain, compensation, and location.',
  },
  {
    step: '03',
    icon: FileCheck2,
    title: 'Close Skill Gaps & Build Resume',
    description:
      'Run skill-gap diagnostics for your target role and export an ATS-friendly resume tailored to your profile.',
  },
  {
    step: '04',
    icon: Rocket,
    title: 'Apply & Track Outcomes',
    description:
      'Save opportunities, apply through verified links, and monitor every stage inside your NEXIQ dashboard.',
  },
];

export default function HowItWorksSection() {
  return (
    <section id="how-it-works" className="section section--dark">
      <div className="container">
        <div className="section-header">
          <span className="section-eyebrow section-eyebrow--dark">Structured Workflow</span>
          <h2 className="section-title section-title--light">
            A clear path from profile setup to your next role.
          </h2>
          <p className="section-subtitle section-subtitle--light">
            Every step inside NEXIQ connects directly to your saved skills, target domains, and
            live opportunity records.
          </p>
        </div>

        <div className="steps-grid">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="step-card">
                <div className="step-card__head">
                  <span className="step-card__num">{item.step}</span>
                  <div className="step-card__icon">
                    <Icon size={20} />
                  </div>
                </div>
                <h3 className="step-card__title">{item.title}</h3>
                <p className="step-card__desc">{item.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
