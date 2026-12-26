/**
 * Shared medicine time formatting utilities.
 *
 * Single source of truth for:
 *   - Formatting scheduledAt times for display
 *   - Relative time ("Later", "2h ago", etc.)
 *   - Dose status display helpers
 */

/**
 * Get the device's IANA timezone (e.g., "Asia/Kolkata", "America/New_York").
 */
export const getDeviceTimezone = () => {
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
    } catch (e) {
        return null;
    }
};

/**
 * Format a medicine dose time for display.
 *
 * @param {string|Date} scheduledAt - The scheduled date
 * @param {string} [format='h:mm A'] - moment.js format string
 * @returns {string} Formatted time string
 */
export const formatMedicineTime = (scheduledAt, format = 'h:mm A') => {
    if (!scheduledAt) return '-';
    const moment = require('moment');
    return moment(scheduledAt).format(format);
};

// Always show the local date. A time alone is ambiguous for tomorrow's dose.
export const formatNextDose = scheduledAt => {
    if (!scheduledAt || !Number.isFinite(new Date(scheduledAt).getTime())) return '-';
    return formatMedicineTime(scheduledAt, 'D MMM') + '\n' + formatMedicineTime(scheduledAt);
};

/**
 * Format a medicine dose date for history display.
 *
 * @param {string|Date} scheduledAt
 * @param {string} format - moment.js format (default: 'ddd, MMM D')
 * @returns {string}
 */
export const formatMedicineDate = (scheduledAt, format = 'ddd, MMM D') => {
    if (!scheduledAt) return '-';
    const moment = require('moment');
    return moment(scheduledAt).format(format);
};

/**
 * Format a medicine dose with full date + time.
 *
 * @param {string|Date} scheduledAt
 * @returns {string}
 */
export const formatMedicineDateTime = (scheduledAt) => {
    if (!scheduledAt) return '-';
    const moment = require('moment');
    return moment(scheduledAt).format('MMM D, h:mm A');
};

/**
 * Get relative time display for a medicine dose.
 *
 * Rules:
 *   - Future today: "Later" or "Due in Xh"
 *   - Past today: "Xh ago" or "Xm ago"
 *   - Yesterday: "Yesterday"
 *   - Older: "MMM D"
 *   - Missed status: "Missed"
 *
 * @param {string|Date} scheduledAt
 * @param {string} status - 'UPCOMING' | 'TAKEN' | 'MISSED' | 'SKIPPED'
 * @returns {string}
 */
export const formatRelativeTime = (scheduledAt, status = 'UPCOMING') => {
    if (!scheduledAt) return '-';

    const moment = require('moment');
    const now = moment();
    const sched = moment(scheduledAt);

    // For missed doses, show "Missed" plus relative time
    if (status === 'MISSED') {
        const diffHours = now.diff(sched, 'hours');
        if (diffHours < 1) return `Missed (${now.diff(sched, 'minutes')}m ago)`;
        if (diffHours < 24) return `Missed (${diffHours}h ago)`;
        return `Missed (${sched.format('MMM D')})`;
    }

    // For taken doses, show when it was given
    if (status === 'TAKEN') {
        return sched.format('h:mm A');
    }

    // For upcoming doses
    if (status === 'UPCOMING') {
        const nowMs = now.valueOf();
        const schedMs = sched.valueOf();
        const diffMin = Math.round((schedMs - nowMs) / 60000);

        if (diffMin < 0) {
            // Past but still UPCOMING (not yet auto-marked)
            const ago = Math.abs(diffMin);
            if (ago < 60) return `${ago}m ago`;
            return `${Math.floor(ago / 60)}h ago`;
        }

        if (diffMin === 0) return 'Now';
        if (diffMin < 60) return `Due in ${diffMin}m`;
        if (diffMin < 120) return 'Due in 1h';
        if (sched.isSame(now, 'day')) return `Later (${sched.format('h:mm A')})`;
        if (sched.isSame(now.clone().add(1, 'day'), 'day')) return `Tomorrow ${sched.format('h:mm A')}`;
        return sched.format('MMM D, h:mm A');
    }

    // Skipped
    if (status === 'SKIPPED') {
        return `Skipped (${sched.format('MMM D')})`;
    }

    return sched.format('h:mm A');
};

/**
 * Get the color for a dose status.
 *
 * @param {string} status
 * @param {object} colorMap - optional custom color map
 * @returns {string}
 */
export const getStatusColor = (status, colorMap = null) => {
    const defaults = {
        TAKEN: '#2ECC71',
        MISSED: '#E74C3C',
        UPCOMING: '#3498DB',
        SKIPPED: '#F39C12',
    };
    const map = colorMap || defaults;
    return map[status] || '#95A5A6';
};

/**
 * Get the display label for a dose status.
 *
 * @param {string} status
 * @returns {string}
 */
export const getStatusLabel = (status) => {
    const labels = {
        TAKEN: 'Taken',
        MISSED: 'Missed',
        // The API keeps the same status during the grace period after the due time.
        UPCOMING: 'Pending',
        SKIPPED: 'Skipped',
    };
    return labels[status] || status || 'Unknown';
};
// Never substitute another dose if the selected row disappears during a refresh.
export const buildDoseQueue = (medicines, doseId) => {
    const queue = medicines.map(medicine => {
        const sorted = [...(medicine.doses || [])].sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
        const selected = doseId && sorted.find(d => String(d.id) === String(doseId));
        const pending = sorted.find(d => d.status === 'UPCOMING' || d.status === 'MISSED');
        return { medicine, targetDose: selected || pending || null, fallbackDose: sorted[0] };
    }).filter(item => item.fallbackDose);
    if (doseId && !queue.some(item => String(item.targetDose?.id) === String(doseId))) return [];
    return queue;
};
