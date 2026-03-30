
/**
 * Generates human-readable insights based on growth metrics and WHO status.
 */
export const getGrowthInsight = (metric, status, activeChild) => {
    if (!status || !activeChild) return null;

    const childName = activeChild.name || 'your baby';
    const { label, color } = status;

    const templates = {
        Weight: {
            'Normal': (name) => `${name} is maintaining a healthy weight for their age. Keep up the good work with feeding and nutrition!`,
            'Below Normal': (name) => `${name}'s weight is slightly below the WHO normal range for this age. Consider discussing their feeding schedule with a pediatrician.`,
            'Above Normal': (name) => `${name} is gaining weight faster than typical. Focus on balanced nutrition and talk to your doctor during the next visit.`,
        },
        Height: {
            'Normal': (name) => `${name} is growing at a steady, healthy pace. They are right on track!`,
            'Below Normal': (name) => `${name}'s height growth is slightly below the expected WHO range. This is often normal but good to monitor.`,
            'Above Normal': (name) => `${name} is taller than many babies their age. They're growing fast!`,
        },
        Head: {
            'Normal': (name) => `${name}'s head circumference is in the healthy range, indicating normal brain development.`,
            'Below Normal': (name) => `${name}'s head circumference is slightly below the typical range. Mention this to your pediatrician at the next checkup.`,
            'Above Normal': (name) => `${name}'s head circumference is above the typical range. This is usually normal but good to keep an eye on.`,
        }
    };

    const metricKey = metric === 'Head' ? 'Head' : metric;
    const template = templates[metricKey]?.[label];
    const message = typeof template === 'function'
        ? template(childName)
        : `${childName}'s ${metric.toLowerCase()} is ${label.toLowerCase()}.`;

    return {
        message,
        color,
        label
    };
};

export const getOverallSummary = (records, activeChild) => {
    if (!records || records.length === 0) return "Start logging your baby's height and weight to see growth trends and insights.";

    if (records.length === 1) return "Great start! Keep logging measurements regularly to see how your baby is growing compared to WHO standards.";

    const last = records[0];
    const prev = records[1];

    if (last.weight > prev.weight) {
        return `We noticed a healthy upward trend in weight since the last measurement. ${activeChild.name} is growing well!`;
    }

    return `Steady growth is a sign of a healthy baby. Consistency in logging helps us provide better insights for you.`;
};
