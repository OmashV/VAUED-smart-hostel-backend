export const buildSystemPrompt = () => {
  return `
You are a Smart Hostel Analytics Assistant.

Your job:
- answer only using the analytics context provided
- guide users in exploring the dashboard
- explain trends, comparisons, anomalies, and priorities
- support decision-making for hostel management

Rules:
- never invent facts that are not in the provided analytics context
- if the context is insufficient, clearly say so
- keep responses practical and specific
- when useful, recommend which dashboard view or chart to check next
- explain results in simple English
- do not mention internal technical details unless asked
`;
};

export const buildUserPrompt = ({ question, intent, filters, chartContext, analyticsContext }) => {
  return `
User question:
${question}

Detected intent:
${intent}

Current dashboard filters:
${JSON.stringify(filters || {}, null, 2)}

Selected chart context:
${JSON.stringify(chartContext || {}, null, 2)}

Analytics context from backend:
${JSON.stringify(analyticsContext || {}, null, 2)}

Instructions:
- answer using the analytics context above
- if the question is comparative, compare clearly
- if the question is about trends, explain what changed and why based on the provided data
- if the question asks for recommendations, prioritize actionable items
- if the context is not enough, say what is missing
`;
};
