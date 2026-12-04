export function formatCompensation(opportunity) {
  if (!opportunity) return 'Not specified';
  const { salaryMin, salaryMax, salaryCurrency, salaryPeriod, compensationType } = opportunity;

  if (salaryMin !== null && salaryMin !== undefined) {
    const currency = salaryCurrency || '';
    const minStr = Number(salaryMin).toLocaleString();
    const maxStr =
      salaryMax !== null && salaryMax !== undefined && salaryMax !== salaryMin
        ? ` – ${Number(salaryMax).toLocaleString()}`
        : '';
    const period = salaryPeriod ? ` / ${salaryPeriod}` : '';
    return `${currency} ${minStr}${maxStr}${period}`.trim();
  }

  if (compensationType === 'unpaid') {
    return 'Unpaid';
  }
  if (compensationType === 'paid') {
    return 'Paid (Amount not specified)';
  }
  return 'Not specified';
}

export function formatDeadline(deadline) {
  if (!deadline) return 'Not specified';
  const date = new Date(deadline);
  if (Number.isNaN(date.getTime())) return 'Not specified';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatWorkMode(mode) {
  if (!mode) return 'Not specified';
  const map = {
    remote: 'Remote',
    hybrid: 'Hybrid',
    onsite: 'On-site',
  };
  return map[mode.toLowerCase()] || mode;
}

export const APPLICATION_STATUSES = [
  { value: 'interested', label: 'Interested' },
  { value: 'applied', label: 'Applied' },
  { value: 'assessment', label: 'Assessment' },
  { value: 'interview', label: 'Interview' },
  { value: 'offer', label: 'Offer' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'withdrawn', label: 'Withdrawn' },
];
