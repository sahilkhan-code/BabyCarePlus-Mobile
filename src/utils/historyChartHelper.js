import moment from 'moment';

export const groupLast7Days = (logs, type) => {
    const last7 = [];

    // create last 7 day keys
    for (let i = 6; i >= 0; i--) {
        const date = moment().subtract(i, 'days');
        last7.push({
            key: date.format('YYYY-MM-DD'),
            label: date.format('dd'), // Mon Tue Wed
            value: 0,
        });
    }

    logs.forEach(item => {
        const dayKey = moment(item.time || item.createdAt).format('YYYY-MM-DD');
        const dayObj = last7.find(d => d.key === dayKey);
        if (!dayObj) return;

        // ALL TAB
        if (type === 'all') {
            dayObj.value += 1;
        }

        // FEEDING TAB
        if (type === 'feeding') {
            if (item.feedMl) dayObj.value += Number(item.feedMl);
        }

        // SLEEP TAB (minutes)
        if (type === 'sleep') {
            if (item.durationMin) dayObj.value += Number(item.durationMin);
        }

        // DIAPER TAB
        if (type === 'diaper') {
            dayObj.value += 1;
        }
    });

    return last7.map(d => ({
        label: d.label,
        value: d.value,
    }));
};
