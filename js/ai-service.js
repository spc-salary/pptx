export const AIService = {
    isConfigured: false,

    async checkStatus() {
        try {
            const res = await fetch('/api/ai/status');
            const data = await res.json();
            this.isConfigured = data.configured;
            return data;
        } catch {
            this.isConfigured = false;
            return { configured: false, model: 'Offline Demo' };
        }
    },

    async generateFullPresentation(params) {
        const systemInstruction = `أنت خبير تصميم عروض تقديمية ومستشار استراتيجي. قم بإنشاء عرض تقديمي متكامل بصيغة JSON حصراً.
يجب أن يكون الهيكل كالتالي:
{
  "title": "عنوان العرض",
  "palette": { "bg": "#ffffff", "primary": "#1e3a8a", "accent": "#0284c7", "text": "#0f172a" },
  "slides": [
    {
      "layout": "title | content | kpi | chart",
      "title": "عنوان الشريحة",
      "subtitle": "عنوان فرعي اختياري",
      "bullets": ["نقطة 1", "نقطة 2", "نقطة 3"],
      "chartData": { "labels": ["أ", "ب", "ج"], "values": [30, 60, 90], "label": "البيانات" },
      "notes": "ملاحظات المقدم لهذه الشريحة"
    }
  ]
}`;

        const prompt = `أنشئ عرضاً تقديمياً احترافياً بالمواصفات التالية:
- الموضوع: ${params.topic}
- الوصف والأهداف: ${params.description || 'اقترح أهدافاً استراتيجية شاملة'}
- الجمهور المستهدف: ${params.audience || 'عام واحترافي'}
- عدد الشرائح: ${params.slideCount}
- الأسلوب: ${params.tone}
- اللغة: ${params.language === 'ar' ? 'العربية الفصحى الاحترافية' : 'English'}`;

        try {
            const response = await fetch('/api/ai/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt, systemInstruction, responseFormat: 'json' })
            });

            if (response.status === 503) {
                throw new Error('API_KEY_MISSING');
            }
            if (!response.ok) throw new Error('AI_FAILED');

            const data = await response.json();
            const parsed = JSON.parse(data.result);
            return { source: 'live-ai', data: this.mapAIResponseToSlides(parsed, params.language) };

        } catch (err) {
            // وضع تجريبي محدود عند عدم توفر مفتاح API مع تنبيه صريح للمستخدم
            return {
                source: 'demo-fallback',
                warning: 'تنبيه: مفتاح API غير مضبوط في الخادم الخلفي (.env). تم توليد هيكل تجريبي محدود للمعاينة.',
                data: this.buildDemoFallbackPresentation(params)
            };
        }
    },

    async editTextWithAI(text, action, context = '') {
        const prompts = {
            rewrite: `أعد صياغة النص التالي بأسلوب عرض تقديمي احترافي ومؤثر دون مقدمات:\n"${text}"`,
            shorten: `اختصر النص التالي ليكون مناسباً لشريحة عرض تقديمي مركزة:\n"${text}"`,
            expand: `وسّع الفكرة التالية وأضف تفاصيل احترافية موجزة:\n"${text}"`,
            bullets: `حوّل النص التالي إلى 3 أو 4 نقاط رئيسية مختصرة:\n"${text}"`,
            grammar: `صحح الأخطاء الإملائية والنحوية في النص التالي وأرجعه مصححاً فقط:\n"${text}"`,
            add_slide_context: `بناءً على سياق العرض "${context}"، اقترح عنواناً و3 نقاط لشريحة جديدة مكملة بصيغة نصية واضحة.`
        };

        const res = await fetch('/api/ai/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                prompt: prompts[action] || prompts.rewrite,
                systemInstruction: 'أنت مساعد تحرير عروض تقديمية. أجب بالمحتوى المطلوب مباشرة دون أي عبارات ترحيبية.'
            })
        });

        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.message || 'تعذر الاتصال بالذكاء الاصطناعي');
        }
        const data = await res.json();
        return data.result.trim();
    },

    mapAIResponseToSlides(aiJson, lang) {
        const align = lang === 'ar' ? 'right' : 'left';
        const p = aiJson.palette || { bg: '#ffffff', primary: '#1e3a8a', accent: '#2563eb', text: '#0f172a' };

        const slides = aiJson.slides.map((s, idx) => {
            const elements = [];
            if (idx === 0 || s.layout === 'title') {
                elements.push(
                    { id: `el-${Date.now()}-1`, type: 'shape', x: 0, y: 0, w: 960, h: 14, bgColor: p.accent, color: p.accent },
                    { id: `el-${Date.now()}-2`, type: 'text', x: 80, y: 170, w: 800, h: 100, content: s.title, fontSize: 42, bold: true, color: p.primary, align: 'center' },
                    { id: `el-${Date.now()}-3`, type: 'text', x: 120, y: 290, w: 720, h: 70, content: s.subtitle || '', fontSize: 22, color: p.text, align: 'center' }
                );
            } else {
                elements.push(
                    { id: `el-${Date.now()}-1`, type: 'text', x: 60, y: 35, w: 840, h: 60, content: s.title, fontSize: 30, bold: true, color: p.primary, align },
                    { id: `el-${Date.now()}-2`, type: 'shape', x: 60, y: 100, w: 840, h: 3, bgColor: p.accent, color: p.accent }
                );

                const bulletText = (s.bullets || []).map(b => `• ${b}`).join('\n\n');
                if (s.chartData && s.chartData.values?.length) {
                    elements.push(
                        { id: `el-${Date.now()}-3`, type: 'text', x: 500, y: 130, w: 400, h: 340, content: bulletText, fontSize: 20, color: p.text, align },
                        { id: `el-${Date.now()}-4`, type: 'chart', x: 60, y: 130, w: 410, h: 340, chartType: 'bar', chartData: s.chartData }
                    );
                } else {
                    elements.push(
                        { id: `el-${Date.now()}-3`, type: 'text', x: 60, y: 130, w: 840, h: 350, content: bulletText, fontSize: 22, color: p.text, align }
                    );
                }
            }
            return {
                id: `slide-${Date.now()}-${idx}`,
                bg: p.bg,
                notes: s.notes || '',
                elements
            };
        });

        return { title: aiJson.title, slides };
    },

    buildDemoFallbackPresentation(params) {
        const align = params.language === 'ar' ? 'right' : 'left';
        return {
            title: params.topic,
            slides: [
                {
                    id: 'demo-1', bg: '#1e3a8a', notes: 'شريحة الغلاف (وضع تجريبي)',
                    elements: [
                        { id: 'd1', type: 'text', x: 80, y: 180, w: 800, h: 90, content: params.topic, fontSize: 42, bold: true, color: '#ffffff', align: 'center' },
                        { id: 'd2', type: 'text', x: 80, y: 290, w: 800, h: 60, content: `الجمهور: ${params.audience || 'عام'} | الأسلوب: ${params.tone}`, fontSize: 20, color: '#93c5fd', align: 'center' }
                    ]
                },
                {
                    id: 'demo-2', bg: '#ffffff', notes: 'نموذج محتوى تجريبي',
                    elements: [
                        { id: 'd3', type: 'text', x: 60, y: 40, w: 840, h: 60, content: 'المحاور الرئيسية للموضوع (وضع المعاينة)', fontSize: 30, bold: true, color: '#1e3a8a', align },
                        { id: 'd4', type: 'text', x: 60, y: 130, w: 840, h: 320, content: '• لتفعيل التوليد الذكي الحقيقي، أضف مفتاح AI_API_KEY في ملف .env\n• يمكنك تعديل جميع النصوص وإضافة الرسوم البيانية بحرية\n• يدعم النظام التصدير المباشر إلى PowerPoint و PDF', fontSize: 22, color: '#0f172a', align }
                    ]
                }
            ]
        };
    }
};
