export const TEMPLATE_CATEGORIES = [
    "الأعمال والشركات", "الاجتماعات الإدارية", "التقارير السنوية والدورية",
    "الموارد البشرية وشؤون العاملين", "الخطط والاستراتيجيات", "المشاريع والمبادرات",
    "التعليم والتدريب", "المحاضرات والدورات التدريبية", "المؤتمرات والندوات",
    "التسويق والمبيعات", "الإحصائيات وتحليل البيانات", "الإنجازات والمؤشرات",
    "الخطط المالية", "السلامة المهنية", "التكنولوجيا والابتكار", "العروض الإبداعية الحديثة"
];

const ARCHITECTURES = [
    {
        archId: 'executive-split',
        archName: 'تنفيذي مقسوم',
        palette: { bg: '#ffffff', primary: '#1e3a8a', accent: '#d97706', text: '#0f172a', cardBg: '#f1f5f9' },
        buildSlides: (cat, p) => [
            {
                id: 's1', bg: p.primary, notes: 'شريحة الافتتاح الرسمية',
                elements: [
                    { id: 'e1', type: 'shape', x: 0, y: 0, w: 320, h: 540, bgColor: p.accent, color: p.accent },
                    { id: 'e2', type: 'text', x: 360, y: 160, w: 540, h: 90, content: `عرض ${cat}`, fontSize: 42, bold: true, color: '#ffffff', align: 'right' },
                    { id: 'e3', type: 'text', x: 360, y: 270, w: 540, h: 60, content: 'رؤية استراتيجية متكاملة وخطة عمل تنفيذية', fontSize: 22, color: '#e2e8f0', align: 'right' }
                ]
            },
            {
                id: 's2', bg: p.bg, notes: 'عرض مؤشرات الأداء الرئيسية',
                elements: [
                    { id: 'e4', type: 'text', x: 60, y: 40, w: 840, h: 60, content: 'أبرز المؤشرات والنتائج المحققة', fontSize: 32, bold: true, color: p.primary, align: 'right' },
                    { id: 'e5', type: 'shape', x: 60, y: 140, w: 260, h: 280, bgColor: p.cardBg, color: p.primary },
                    { id: 'e6', type: 'text', x: 80, y: 180, w: 220, h: 180, content: '94%\nمعدل الإنجاز العام للمبادرات', fontSize: 26, bold: true, color: p.primary, align: 'center' },
                    { id: 'e7', type: 'shape', x: 350, y: 140, w: 260, h: 280, bgColor: p.cardBg, color: p.primary },
                    { id: 'e8', type: 'text', x: 370, y: 180, w: 220, h: 180, content: '+38%\nنمو الكفاءة التشغيلية', fontSize: 26, bold: true, color: p.accent, align: 'center' },
                    { id: 'e9', type: 'shape', x: 640, y: 140, w: 260, h: 280, bgColor: p.cardBg, color: p.primary },
                    { id: 'e10', type: 'text', x: 660, y: 180, w: 220, h: 180, content: '12M\nالعائد الاستثماري المستهدف', fontSize: 26, bold: true, color: p.primary, align: 'center' }
                ]
            }
        ]
    },
    {
        archId: 'modern-dark-tech',
        archName: 'تقني داكن عصري',
        palette: { bg: '#0f172a', primary: '#38bdf8', accent: '#818cf8', text: '#f8fafc', cardBg: '#1e293b' },
        buildSlides: (cat, p) => [
            {
                id: 's1', bg: p.bg, notes: 'مقدمة تقنية حديثة',
                elements: [
                    { id: 'e1', type: 'shape', x: 60, y: 80, w: 120, h: 8, bgColor: p.primary, color: p.primary },
                    { id: 'e2', type: 'text', x: 60, y: 120, w: 840, h: 100, content: `منظومة ${cat} المتقدمة`, fontSize: 44, bold: true, color: p.text, align: 'right' },
                    { id: 'e3', type: 'text', x: 60, y: 240, w: 700, h: 80, content: 'تحليل البيانات، الأتمتة، واستشراف المستقبل الرقمي', fontSize: 22, color: p.primary, align: 'right' }
                ]
            },
            {
                id: 's2', bg: p.bg, notes: 'رسم بياني تحليلي',
                elements: [
                    { id: 'e4', type: 'text', x: 60, y: 35, w: 840, h: 55, content: 'تحليل النمو والأداء الربعي', fontSize: 30, bold: true, color: p.primary, align: 'right' },
                    { id: 'e5', type: 'chart', x: 80, y: 110, w: 500, h: 360, chartType: 'bar', chartData: { labels: ['Q1', 'Q2', 'Q3', 'Q4'], values: [45, 68, 82, 95], label: 'مؤشر الأداء' } },
                    { id: 'e6', type: 'text', x: 610, y: 130, w: 290, h: 300, content: '• تصاعد مستمر في الأداء\n• تحقيق المستهدفات قبل الموعد\n• توصيات بالتوسع في الربع القادم', fontSize: 20, color: p.text, align: 'right' }
                ]
            }
        ]
    },
    {
        archId: 'minimal-editorial',
        archName: 'تحريري هادئ',
        palette: { bg: '#fafaf9', primary: '#18181b', accent: '#10b981', text: '#27272a', cardBg: '#f4f4f5' },
        buildSlides: (cat, p) => [
            {
                id: 's1', bg: p.bg, notes: 'شريحة افتتاحية أنيقة',
                elements: [
                    { id: 'e1', type: 'text', x: 100, y: 180, w: 760, h: 90, content: cat, fontSize: 46, bold: true, color: p.primary, align: 'center' },
                    { id: 'e2', type: 'shape', x: 430, y: 290, w: 100, h: 6, bgColor: p.accent, color: p.accent },
                    { id: 'e3', type: 'text', x: 150, y: 320, w: 660, h: 60, content: 'وثيقة عمل منظمة ومصممة للوضوح والتأثير', fontSize: 20, color: '#52525b', align: 'center' }
                ]
            }
        ]
    },
    {
        archId: 'diagonal-creative',
        archName: 'إبداعي ديناميكي',
        palette: { bg: '#ffffff', primary: '#7c3aed', accent: '#ec4899', text: '#1e1b4b', cardBg: '#f5f3ff' },
        buildSlides: (cat, p) => [
            {
                id: 's1', bg: p.cardBg, notes: 'تصميم إبداعي جذاب',
                elements: [
                    { id: 'e1', type: 'shape', x: 0, y: 0, w: 960, h: 18, bgColor: p.primary, color: p.primary },
                    { id: 'e2', type: 'text', x: 80, y: 150, w: 800, h: 100, content: `مبادرة ${cat}`, fontSize: 44, bold: true, color: p.primary, align: 'right' },
                    { id: 'e3', type: 'text', x: 80, y: 270, w: 750, h: 80, content: 'أفكار خارج الصندوق وحلول مبتكرة قابلة للتطبيق الفوري', fontSize: 22, color: p.text, align: 'right' }
                ]
            }
        ]
    },
    {
        archId: 'corporate-emerald',
        archName: 'مؤسسي زمردي',
        palette: { bg: '#ffffff', primary: '#065f46', accent: '#059669', text: '#064e3b', cardBg: '#ecfdf5' },
        buildSlides: (cat, p) => [
            {
                id: 's1', bg: p.primary, notes: 'غلاف مؤسسي',
                elements: [
                    { id: 'e1', type: 'text', x: 80, y: 170, w: 800, h: 90, content: `تقرير ${cat}`, fontSize: 42, bold: true, color: '#ffffff', align: 'right' },
                    { id: 'e2', type: 'text', x: 80, y: 280, w: 800, h: 60, content: 'الاستدامة، الحوكمة، والتميز المؤسسي', fontSize: 22, color: '#a7f3d0', align: 'right' }
                ]
            }
        ]
    },
    {
        archId: 'warm-crimson',
        archName: 'قيادي جريء',
        palette: { bg: '#fff1f2', primary: '#9f1239', accent: '#e11d48', text: '#4c0519', cardBg: '#ffffff' },
        buildSlides: (cat, p) => [
            {
                id: 's1', bg: p.bg, notes: 'غلاف قيادي',
                elements: [
                    { id: 'e1', type: 'shape', x: 880, y: 60, w: 20, h: 420, bgColor: p.accent, color: p.accent },
                    { id: 'e2', type: 'text', x: 80, y: 170, w: 770, h: 100, content: `خطة ${cat}`, fontSize: 42, bold: true, color: p.primary, align: 'right' },
                    { id: 'e3', type: 'text', x: 80, y: 280, w: 770, h: 60, content: 'نحو ريادة السوق وتحقيق الأهداف الاستراتيجية', fontSize: 22, color: p.text, align: 'right' }
                ]
            }
        ]
    },
    {
        archId: 'academic-slate',
        archName: 'أكاديمي منهجي',
        palette: { bg: '#f8fafc', primary: '#334155', accent: '#0284c7', text: '#0f172a', cardBg: '#e2e8f0' },
        buildSlides: (cat, p) => [
            {
                id: 's1', bg: p.bg, notes: 'غلاف محاضرة أو دورة',
                elements: [
                    { id: 'e1', type: 'shape', x: 60, y: 60, w: 840, h: 420, bgColor: '#ffffff', color: p.primary },
                    { id: 'e2', type: 'text', x: 100, y: 170, w: 760, h: 90, content: `برنامج ${cat}`, fontSize: 40, bold: true, color: p.primary, align: 'center' },
                    { id: 'e3', type: 'text', x: 100, y: 280, w: 760, h: 60, content: 'إعداد وتقديم: قسم التطوير والمعرفة', fontSize: 20, color: p.accent, align: 'center' }
                ]
            }
        ]
    }
];

export function generateTemplateLibrary() {
    const templates = [];
    let counter = 1;
    TEMPLATE_CATEGORIES.forEach((category, catIdx) => {
        ARCHITECTURES.forEach((arch, archIdx) => {
            templates.push({
                id: `tpl-${counter++}`,
                title: `${category} - ${arch.archName}`,
                category,
                palette: arch.palette,
                slides: arch.buildSlides(category, arch.palette)
            });
        });
    });
    return templates; // 16 * 7 = 112 قالب فعلي متنوع
}
