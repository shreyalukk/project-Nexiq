export async function exportResumeToPdf(resumeTitle, resumeData) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 48;

  const ensureSpace = (needed = 24) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = 48;
    }
  };

  const addSectionHeader = (title) => {
    ensureSpace(34);
    y += 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(title.toUpperCase(), margin, y);
    y += 4;
    doc.setDrawColor(100, 116, 139);
    doc.setLineWidth(0.6);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  const addWrappedText = (text, fontSize = 10, bold = false) => {
    if (!text) return;
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(30, 41, 59);
    const lines = doc.splitTextToSize(String(text), maxWidth);
    for (const line of lines) {
      ensureSpace(15);
      doc.text(line, margin, y);
      y += fontSize + 4;
    }
  };

  // Header
  const personal = resumeData.personal || {};
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(2, 16, 36);
  doc.text(personal.fullName || 'Your Name', margin, y);
  y += 18;

  const contactParts = [
    personal.email,
    personal.phone,
    personal.location,
  ].filter(Boolean);
  if (contactParts.length > 0) {
    addWrappedText(contactParts.join('  |  '), 9.5, false);
  }

  const links = resumeData.links || {};
  const linkParts = [
    links.linkedin ? `LinkedIn: ${links.linkedin}` : '',
    links.github ? `GitHub: ${links.github}` : '',
    links.portfolio ? `Portfolio: ${links.portfolio}` : '',
  ].filter(Boolean);
  if (linkParts.length > 0) {
    addWrappedText(linkParts.join('  |  '), 9, false);
  }

  if (resumeData.objective) {
    addSectionHeader('Career Objective');
    addWrappedText(resumeData.objective, 10);
  }

  if (resumeData.education?.length) {
    addSectionHeader('Education');
    resumeData.education.forEach((edu) => {
      const heading = [edu.degree, edu.institution].filter(Boolean).join(' — ');
      if (heading) addWrappedText(heading, 10.5, true);
      const sub = [edu.period, edu.score].filter(Boolean).join('  |  ');
      if (sub) addWrappedText(sub, 9.5);
      y += 4;
    });
  }

  if (resumeData.skills?.length) {
    addSectionHeader('Technical Skills');
    addWrappedText(resumeData.skills.join(', '), 10);
  }

  if (resumeData.experience?.length) {
    addSectionHeader('Experience');
    resumeData.experience.forEach((exp) => {
      const heading = [exp.role, exp.company].filter(Boolean).join(' — ');
      if (heading) addWrappedText(heading, 10.5, true);
      if (exp.period) addWrappedText(exp.period, 9.5);
      if (exp.summary) addWrappedText(exp.summary, 9.5);
      y += 4;
    });
  }

  if (resumeData.projects?.length) {
    addSectionHeader('Projects');
    resumeData.projects.forEach((proj) => {
      const heading = [proj.name, proj.tech].filter(Boolean).join(' | ');
      if (heading) addWrappedText(heading, 10.5, true);
      if (proj.summary) addWrappedText(proj.summary, 9.5);
      y += 4;
    });
  }

  if (resumeData.certifications?.length) {
    addSectionHeader('Certifications');
    resumeData.certifications.forEach((cert) => {
      addWrappedText(`• ${cert}`, 9.5);
    });
  }

  if (resumeData.achievements?.length) {
    addSectionHeader('Achievements');
    resumeData.achievements.forEach((ach) => {
      addWrappedText(`• ${ach}`, 9.5);
    });
  }

  const safeName = (resumeTitle || personal.fullName || 'NEXIQ_Resume')
    .replace(/[^a-z0-9_-]+/gi, '_');
  doc.save(`${safeName}.pdf`);
}
