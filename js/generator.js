/* إنشاء عروض تلقائي محلياً دون خدمات ذكاء اصطناعي أو API أو خادم خلفي. */
const THEMES = [
    { name: 'أزرق تنفيذي', bg: '#f4f7fc', surface: '#ffffff', primary: '#153e75', accent: '#2f80ed', text: '#1e293b', soft: '#e8f1ff', dark: '#102a50' },
    { name: 'زمردي حديث', bg: '#f1f8f5', surface: '#ffffff', primary: '#075e4b', accent: '#10a37f', text: '#173b34', soft: '#def5ec', dark: '#064437' },
    { name: 'بنفسجي إبداعي', bg: '#f7f5fc', surface: '#ffffff', primary: '#51358c', accent: '#9270e8', text: '#29213d', soft: '#eee8ff', dark: '#35215f' },
    { name: 'مرجاني دافئ', bg: '#fff7f3', surface: '#ffffff', primary: '#9b3d2c', accent: '#ed795b', text: '#432c27', soft: '#ffebe4', dark: '#6f2d22' },
    { name: 'داكن فاخر', bg: '#101827', surface: '#1b293d', primary: '#e8eef8', accent: '#50c5c0', text: '#e5edf7', soft: '#263a50', dark: '#0a111d' },
    { name: 'ذهبي أكاديمي', bg: '#faf8f1', surface: '#ffffff', primary: '#59451c', accent: '#bd963e', text: '#342f24', soft: '#f4edda', dark: '#3e3218' }
];

const clean = value => String(value || '').replace(/\s+/g, ' ').trim();
const uid = (prefix = 'el') => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

function svgData(title, theme, variant = 0) {
    const safeTitle = clean(title).slice(0, 34).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[ch]));
    const shapes = [
        `<circle cx="235" cy="145" r="105" fill="${theme.accent}" opacity=".20"/><circle cx="235" cy="145" r="70" fill="none" stroke="${theme.accent}" stroke-width="18"/><path d="M65 300 L180 185 L265 270 L365 135" fill="none" stroke="${theme.accent}" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/><circle cx="365" cy="135" r="18" fill="${theme.primary}"/>`,
        `<rect x="75" y="65" width="290" height="210" rx="28" fill="${theme.accent}" opacity=".18"/><rect x="110" y="105" width="220" height="24" rx="12" fill="${theme.primary}"/><rect x="110" y="150" width="165" height="15" rx="7" fill="${theme.accent}"/><rect x="110" y="183" width="195" height="15" rx="7" fill="${theme.accent}" opacity=".55"/><circle cx="330" cy="275" r="48" fill="${theme.accent}" opacity=".75"/>`,
        `<path d="M75 285 L220 55 L365 285 Z" fill="${theme.accent}" opacity=".22"/><path d="M135 285 L220 145 L305 285 Z" fill="${theme.primary}" opacity=".8"/><circle cx="220" cy="115" r="34" fill="${theme.accent}"/>`
    ];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="440" height="360" viewBox="0 0 440 360"><rect width="440" height="360" rx="34" fill="${theme.soft}"/>${shapes[variant % shapes.length]}<text x="220" y="330" text-anchor="middle" font-family="Arial,sans-serif" font-size="18" font-weight="700" fill="${theme.primary}">${safeTitle}</text></svg>`;
    const bytes = new TextEncoder().encode(svg);
    let binary = '';
    bytes.forEach(byte => binary += String.fromCharCode(byte));
    return `data:image/svg+xml;base64,${btoa(binary)}`;
}

function isHeading(line, nextLine = '') {
    if (/^#{1,4}\s+/.test(line)) return true;
    if (/^(?:[أإ]ولاً|ثانياً|ثالثاً|رابعاً|خامساً|المحور\s|الفصل\s|المرحلة\s)/.test(line)) return true;
    if (/[:：]$/.test(line) && line.length <= 75) return true;
    return line.length <= 58 && !isBullet(line) && (isBullet(nextLine) || nextLine.length > line.length + 12);
}
function isBullet(line) { return /^(?:[-*•▪◦‣]|\d+[.)])\s*/.test(line); }
function stripHeading(line) { return clean(line.replace(/^#{1,4}\s*/, '').replace(/^[\d]+[.)\-]\s*/, '')); }
function splitSentences(text) {
    const parts = clean(text).split(/(?<=[.!؟?؛])\s+/).map(clean).filter(Boolean);
    if (parts.length > 1) return parts;
    const words = clean(text).split(' ');
    const chunks = [];
    for (let i = 0; i < words.length; i += 22) chunks.push(words.slice(i, i + 22).join(' '));
    return chunks;
}

function parseSource(rawText) {
    const lines = String(rawText || '').replace(/\r/g, '').split('\n').map(s => s.trim());
    const sections = [];
    let current = { heading: '', items: [] };
    const flush = () => {
        current.items = current.items.map(clean).filter(Boolean);
        if (current.heading || current.items.length) sections.push(current);
        current = { heading: '', items: [] };
    };
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
        const original = lines[lineIndex];
        const nextLine = lines.slice(lineIndex + 1).find(Boolean) || '';
        if (!original) { if (current.items.length) flush(); continue; }
        if (isHeading(original, nextLine)) {
            flush();
            current.heading = stripHeading(original);
        } else if (isBullet(original)) {
            current.items.push(clean(original.replace(/^(?:[-*•▪◦‣]|\d+[.)])\s*/, '')));
        } else {
            current.items.push(clean(original));
        }
    }
    flush();

    if (!sections.length) return { title: 'عرض تقديمي جديد', sections: [] };
    let title = sections[0].heading || '';
    if (!title && sections[0].items.length) {
        const first = sections[0].items[0];
        title = first.length <= 85 ? first.replace(/[.!؟]+$/, '') : first.split(' ').slice(0, 8).join(' ');
        if (first.length <= 85) sections[0].items.shift();
    }
    title = clean(title) || 'عرض تقديمي';

    const normalized = [];
    sections.forEach((section, index) => {
        let heading = section.heading;
        let items = section.items.slice();
        if (!heading && index === 0) heading = 'نظرة عامة';
        if (!heading && items.length) {
            heading = index === 0 && items[0].length > 85 ? 'نظرة عامة' : items[0].split(/[.!؟:]/)[0].slice(0, 58);
            if (items[0].length <= 58 && items.length > 1) items.shift();
        }
        const expanded = [];
        items.forEach(item => {
            if (item.length > 210 && !isBullet(item)) expanded.push(...splitSentences(item));
            else expanded.push(item);
        });
        for (let i = 0; i < expanded.length; i += 4) {
            normalized.push({ heading: normalized.length && i > 0 ? `${heading} – متابعة` : (heading || `المحور ${normalized.length + 1}`), items: expanded.slice(i, i + 4) });
        }
    });
    return { title, sections: normalized.length ? normalized : [{ heading: 'الفكرة الرئيسية', items: [title] }] };
}

function extractChartData(items) {
    const arabicDigits = value => String(value).replace(/[٠-٩]/g, digit => '٠١٢٣٤٥٦٧٨٩'.indexOf(digit)).replace(/[٬،]/g, ',');
    const rows = items.map((item, index) => {
        const normalized = arabicDigits(item);
        const match = normalized.match(/-?\d+(?:[,.]\d+)?/);
        if (!match) return null;
        const value = Number(match[0].replace(',', '.'));
        const label = clean(normalized.replace(match[0], '').replace(/[%٪]/g, '').replace(/[:：–—-]/g, ' ')).slice(0, 22);
        return Number.isFinite(value) ? { label: label || `البند ${index + 1}`, value } : null;
    }).filter(Boolean);
    return rows.length >= 2 ? { labels: rows.map(row => row.label), values: rows.map(row => row.value), label: 'القيم الواردة في النص' } : null;
}

function textElement(content, x, y, w, h, theme, options = {}) {
    return { id: uid(), type: 'text', x, y, w, h, content, fontSize: options.fontSize || 22, bold: !!options.bold, color: options.color || theme.text, align: options.align || 'right' };
}
function shape(x, y, w, h, color, radius = 18) {
    return { id: uid(), type: 'shape', x, y, w, h, bgColor: color, radius };
}

export const PresentationGenerator = {
    themes: THEMES,
    generate(rawText, variant = 0) {
        const parsed = parseSource(rawText);
        if (!clean(rawText)) throw new Error('ألصق النص الذي تريد تحويله إلى عرض تقديمي أولاً.');
        const theme = THEMES[((variant % THEMES.length) + THEMES.length) % THEMES.length];
        const slides = [];
        const coverArt = svgData(parsed.title, theme, variant);
        slides.push({
            id: uid('slide'), bg: theme.dark, notes: `الغلاف: ${parsed.title}`,
            elements: [
                shape(0, 0, 18, 540, theme.accent),
                textElement(parsed.title, 70, 145, 520, 145, theme, { fontSize: 43, bold: true, color: '#ffffff' }),
                textElement('عرض تقديمي مُنشأ تلقائياً من النص المدخل', 72, 305, 490, 65, theme, { fontSize: 20, color: theme.soft }),
                { id: uid(), type: 'image', x: 590, y: 105, w: 300, h: 285, src: coverArt }
            ]
        });

        parsed.sections.slice(0, 18).forEach((section, index) => {
            const items = section.items.length ? section.items : ['يتناول هذا المحور الفكرة الرئيسية للموضوع.'];
            const sectionChartData = extractChartData(items);
            const layout = sectionChartData ? 2 : (index + variant) % 3;
            const elements = [
                textElement(section.heading || `المحور ${index + 1}`, 58, 35, 840, 62, theme, { fontSize: 30, bold: true, color: theme.primary }),
                shape(58, 105, 120, 6, theme.accent)
            ];
            if (layout === 0) {
                elements.push({ id: uid(), type: 'image', x: 55, y: 145, w: 300, h: 280, src: svgData(section.heading, theme, index + variant) });
                items.slice(0, 4).forEach((item, i) => {
                    const y = 145 + i * 78;
                    elements.push(shape(390, y, 500, 62, theme.surface));
                    elements.push(shape(865, y + 13, 8, 36, theme.accent, 4));
                    elements.push(textElement(item, 410, y + 9, 435, 48, theme, { fontSize: 19 }));
                });
            } else if (layout === 1) {
                items.slice(0, 3).forEach((item, i) => {
                    const x = 58 + i * 280;
                    elements.push(shape(x, 155, 250, 245, theme.surface));
                    elements.push({ id: uid(), type: 'image', x: x + 65, y: 170, w: 120, h: 105, src: svgData(section.heading, theme, i + index + variant) });
                    elements.push(textElement(item, x + 18, 290, 214, 90, theme, { fontSize: 18, bold: true, align: 'center' }));
                });
            } else {
                elements.push(textElement(items.slice(0, 4).map((item, i) => `${i + 1}. ${item}`).join('\n\n'), 75, 145, 520, 320, theme, { fontSize: 21 }));
                elements.push(shape(650, 150, 235, 280, theme.soft));
                const chartData = sectionChartData;
                if (chartData) {
                    elements.push({ id: uid(), type: 'chart', x: 665, y: 175, w: 205, h: 215, chartType: 'bar', chartData });
                } else {
                    elements.push({ id: uid(), type: 'image', x: 665, y: 165, w: 205, h: 210, src: svgData(section.heading, theme, index + variant) });
                }
                elements.push(textElement(`${String(index + 1).padStart(2, '0')}`, 680, 385, 180, 35, theme, { fontSize: 25, bold: true, color: theme.primary, align: 'center' }));
            }
            slides.push({ id: uid('slide'), bg: theme.bg, notes: `${section.heading}\n${items.join('\n')}`, elements });
        });

        if (parsed.sections.length > 1) {
            slides.push({
                id: uid('slide'), bg: theme.primary, notes: 'شريحة ختامية تلخص المحاور الواردة في النص الأصلي.',
                elements: [
                    textElement('الخلاصة', 80, 65, 800, 70, theme, { fontSize: 38, bold: true, color: '#ffffff', align: 'center' }),
                    shape(390, 150, 180, 6, theme.accent),
                    textElement(parsed.sections.slice(0, 5).map((s, i) => `${i + 1}. ${s.heading}`).join('\n\n'), 130, 195, 700, 260, theme, { fontSize: 23, color: '#ffffff' })
                ]
            });
        }

        return {
            id: uid('project'), title: parsed.title, favorite: false,
            sourceText: String(rawText), generationVariant: variant,
            themeName: theme.name, slides
        };
    },

    regenerate(project) {
        const source = project.sourceText || project.slides.map(slide => slide.elements.filter(el => el.type === 'text').map(el => el.content).join('\n')).join('\n\n');
        const nextVariant = ((Number(project.generationVariant) || 0) + 1) % THEMES.length;
        const regenerated = this.generate(source, nextVariant);
        regenerated.id = project.id;
        regenerated.favorite = project.favorite;
        regenerated.updatedAt = new Date().toISOString();
        return regenerated;
    }
};
