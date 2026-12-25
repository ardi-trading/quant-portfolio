// One observation per shared weekday. Values are spread percentage points and prices.
function series(text, price = false) {
    const values = new Map(),
        lines = text.trim().split(/\r?\n/)
    if (lines.length > 30000 || text.length > 2000000) throw Error('Use fewer than 30,000 daily rows and at most 2 MB.')
    const clean = s => s.trim().replace(/^"(.*)"$/, '$1')
    if (lines.shift().split(',').length !== 2) throw Error('Expected a header and exactly two columns.')
    for (const [i, line] of lines.entries()) {
        const parts = line.split(',').map(clean),
            [day, v] = parts
        const date = new Date(day + 'T00:00:00Z')
        if (parts.length !== 2 || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(+date) || date.toISOString().slice(0, 10) !== day) throw Error('Invalid date or columns at row ' + (i + 2))
        if (values.has(day)) throw Error('Duplicate date ' + day)
        if (!v || v === '.' || v === 'NA') {
            values.set(day, null);
            continue
        }
        if (!/^-?\d+(\.\d+)?$/.test(v) || !Number.isFinite(+v) || (price && +v <= 0)) throw Error('Check value at ' + day)
        values.set(day, +v)
    }
    return values
}

function align(a, b) {
    return [...a.keys()].sort().filter(d => a.get(d) != null && b.get(d) != null && ![0, 6].includes(new Date(d).getUTCDay())).map(d => ({
        d,
        x: a.get(d),
        p: b.get(d)
    }))
}

function aggregate(daily, frame) {
    if (frame === 'Daily') return daily
    const buckets = new Map()
    for (const row of daily) {
        // Days since Monday 1970-01-05. Avoid week-number resets in January.
        const key = frame === 'Weekly' ? Math.floor((Date.parse(row.d) / 86400000 - 4) / 7) : row.d.slice(0, 7)
        buckets.set(key, row)
    }
    return [...buckets.values()]
}

function detect(rows, {
    window = 126,
    tail = 10,
    move = 15,
    cooldown = 20,
    expiry = 10
} = {}) {
    let lock = -1,
        armed = null
    const out = []
    for (let i = window; i < rows.length; i++) {
        if (i < lock) continue
        const x = rows[i].x
        if (armed && i - armed.peak > expiry) armed = null
        if (armed) {
            const {
                sign,
                peak
            } = armed
            if (sign * (x - rows[peak].x) > 0) armed.peak = i
            else if (sign * (rows[peak].x - x) * 100 >= move - 1e-9) {
                out.push({
                    ...armed,
                    t: i
                })
                armed = null;
                lock = i + cooldown;
                continue
            }
        }
        if (!armed) {
            const prior = rows.slice(i - window, i).map(r => r.x).sort((a, b) => a - b)
            const n = Math.ceil(window * tail / 100)
            const sign = x > prior[window - n] ? 1 : x < prior[n - 1] ? -1 : 0
            if (sign) armed = {
                sign,
                peak: i,
                start: i
            }
        }
    }
    return out
}

function measure(rows, t, sign, lag = 2, h = 20, radius = 20, band = 5) {
    const entry = t + lag
    if (t < radius || t + radius >= rows.length || entry + h >= rows.length) return null
    const price = i => rows[i].p
    const change = (a, b) => 100 * (price(b) / price(a) - 1)
    let pivot = t
    for (let j = t - radius; j <= t + radius; j++)
        if (sign * (price(j) - price(pivot)) < 0) pivot = j
    const pre = change(t - radius, t),
        post = change(t, t + radius)
    return {
        pre,
        post,
        near: Math.abs(pivot - t) <= band,
        offset: pivot - t,
        turn: sign * pre < 0 && sign * post > 0,
        drift: change(t, entry),
        forward: change(entry, entry + h),
        entry: rows[entry].d,
        path: Array.from({
            length: radius * 2 + 1
        }, (_, i) => change(t, t + i - radius))
    }
}

function median(values) {
    if (!values.length) return null
    const a = values.slice().sort((x, y) => x - y)
    return (a[Math.floor((a.length - 1) / 2)] + a[Math.floor(a.length / 2)]) / 2
}

function summarize(events, sign) {
    const n = events.length
    return {
        n,
        near: events.filter(e => e.near).length,
        turn: events.filter(e => e.turn).length,
        hits: events.filter(e => sign * e.forward > 0).length,
        med: median(events.map(e => e.forward)),
        offset: median(events.map(e => e.offset)),
        prior: events.filter(e => e.offset < 0).length,
        avg: n ? events.reduce((s, e) => s + e.forward, 0) / n : null
    }
}

function study(rows, options = {}) {
    const settings = {
        window: 126,
        tail: 10,
        move: 15,
        cooldown: 20,
        lag: 2,
        h: 20,
        radius: 20,
        band: 5,
        ...options
    }
    const {
        window,
        lag,
        h,
        radius,
        band
    } = settings
    const signals = detect(rows, settings)
    const end = rows.length - Math.max(radius, lag + h)
    const result = {}
    for (const sign of [1, -1]) {
        const events = signals.filter(e => e.sign === sign && e.t < end).map(e => ({
            ...e,
            ...measure(rows, e.t, sign, lag, h, radius, band),
            date: rows[e.t].d
        }))
        const all = []
        for (let t = window; t < end; t++) all.push(measure(rows, t, sign, lag, h, radius, band))
        const past = events.filter(e => e.pre * sign < 0)
        const comparable = all.filter(e => e.pre * sign < 0)
        // Reverse the question: define pivots around the price date, independent of credit.
        const pivots = []
        for (let u = window + band; u < end - band; u++) {
            if (rows.slice(u - radius, u + radius + 1).every((r, j) => j === radius || sign * (r.p - rows[u].p) > 0)) pivots.push(u)
        }
        const caught = pivots.filter(u => events.some(e => Math.abs(e.t - u) <= band))
        result[sign] = {
            coverage: {
                caught: caught.length,
                total: pivots.length
            },
            events,
            stats: summarize(events, sign),
            base: summarize(all, sign),
            pending: signals.filter(e => e.sign === sign && e.t >= end).length,
            conditional: summarize(past, sign),
            control: summarize(comparable, sign)
        }
    }
    return result
}
if (typeof module !== 'undefined') module.exports = {
    series,
    align,
    aggregate,
    detect,
    measure,
    median,
    summarize,
    study
}
