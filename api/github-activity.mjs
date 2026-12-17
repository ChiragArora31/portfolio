const dayMs = 86_400_000;
const githubUrl = 'https://github.com/users/ChiragArora31/contributions';

function renderCalendar(markup) {
    const days = new Map();
    for (const [cell] of markup.matchAll(/<td\b[^>]*>/gi)) {
        const date = cell.match(/\bdata-date="(\d{4}-\d{2}-\d{2})"/)?.[1];
        const level = cell.match(/\bdata-level="([0-4])"/)?.[1];
        if (date && level !== undefined) {
            days.set(date, Number(level));
        }
    }

    const dates = [...days.keys()].sort();
    const start = new Date(dates[0]);
    const end = new Date(dates.at(-1));
    const span = (end - start) / dayMs;
    if (days.size < 350 || !(span >= 349 && span <= 370) || days.size !== span + 1) {
        throw new Error('Unexpected contribution calendar');
    }

    const cells = dates.map(date => {
        const offset = (new Date(date) - start) / dayMs + start.getUTCDay();
        const x = Math.floor(offset / 7) * 14;
        const y = (offset % 7) * 14;
        return `<rect class="level-${days.get(date)}" x="${x}" y="${y}" width="11" height="11" rx="2"/>`;
    }).join('');
    const width = Math.floor((span + start.getUTCDay()) / 7) * 14 + 11;

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 95" width="${width}" height="95">
    <style>
        .level-0{fill:#ebedf0}.level-1{fill:#9be9a8}.level-2{fill:#40c463}.level-3{fill:#30a14e}.level-4{fill:#216e39}
        @media(prefers-color-scheme:dark){
            .level-0{fill:#252b30}.level-1{fill:#0e4429}.level-2{fill:#006d32}.level-3{fill:#26a641}.level-4{fill:#39d353}
        }
    </style>
    ${cells}
</svg>`;
}

export default {
    async fetch() {
        try {
            const upstream = await fetch(githubUrl, { signal: AbortSignal.timeout(5000) });
            if (!upstream.ok) {
                throw new Error(`GitHub returned ${upstream.status}`);
            }
            return new Response(renderCalendar(await upstream.text()), {
                headers: {
                    'Content-Type': 'image/svg+xml; charset=utf-8',
                    'Cache-Control': 'public, max-age=300, s-maxage=21600, stale-while-revalidate=86400',
                    'X-Content-Type-Options': 'nosniff'
                }
            });
        } catch (error) {
            console.error('GitHub contribution chart unavailable:', error.message);
            return new Response('GitHub activity is temporarily unavailable.', {
                status: 503,
                headers: { 'Cache-Control': 'no-store' }
            });
        }
    }
};
