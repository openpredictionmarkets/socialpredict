export const validateAnswerLabels = (answerLabels: string[], hardCap: number) => {
  const trimmedLabels = answerLabels.map((label) => label.trim()).filter(Boolean);
  if (trimmedLabels.length < 2) {
    return { error: 'Add at least two answer options.', labels: [] };
  }
  if (trimmedLabels.length > hardCap) {
    return { error: `Multiple-choice market groups can have up to ${hardCap} answers.`, labels: [] };
  }
  const seen = new Set();
  for (const label of trimmedLabels) {
    if (label.length > 160) {
      return { error: 'Answer labels must be 160 characters or fewer.', labels: [] };
    }
    const key = label.toLowerCase();
    if (seen.has(key)) {
      return { error: 'Answer labels must be unique.', labels: [] };
    }
    seen.add(key);
  }
  return { error: '', labels: trimmedLabels };
};
