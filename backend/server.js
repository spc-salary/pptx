require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '15mb' }));
// Serve the frontend from the repository root (one level above backend).
app.use(express.static(path.join(__dirname, '..')));

// التحقق من حالة اتصال الذكاء الاصطناعي
app.get('/api/ai/status', (req, res) => {
    const hasKey = Boolean(process.env.AI_API_KEY && process.env.AI_API_KEY !== 'sk-your-actual-api-key-here');
    res.json({
        configured: hasKey,
        model: hasKey ? (process.env.AI_MODEL || 'gpt-4o-mini') : 'Demo Mode'
    });
});

// نقطة النهاية لتوليد وتحسين العروض التقديمية
app.post('/api/ai/generate', async (req, res) => {
    const { prompt, systemInstruction, responseFormat } = req.body;
    const apiKey = process.env.AI_API_KEY;

    if (!apiKey || apiKey === 'sk-your-actual-api-key-here') {
        return res.status(503).json({
            error: 'API_KEY_MISSING',
            message: 'مفتاح API غير مضبوط في الخادم الخلفي (.env). سيتم استخدام الوضع التجريبي المحدود.'
        });
    }

    try {
        const response = await fetch(process.env.AI_API_URL || 'https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: process.env.AI_MODEL || 'gpt-4o-mini',
                messages: [
                    { role: 'system', content: systemInstruction },
                    { role: 'user', content: prompt }
                ],
                temperature: 0.7,
                response_format: responseFormat === 'json' ? { type: 'json_object' } : undefined
            })
        });

        if (!response.ok) {
            const errData = await response.text();
            throw new Error(`AI Provider Error: ${response.status} - ${errData}`);
        }

        const data = await response.json();
        const content = data.choices[0].message.content;
        res.json({ result: content });

    } catch (error) {
        console.error('AI Generation Error:', error);
        res.status(500).json({
            error: 'AI_REQUEST_FAILED',
            message: 'حدث خطأ أثناء الاتصال بخدمة الذكاء الاصطناعي.',
            details: error.message
        });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Presentation Studio running at http://localhost:${PORT}`);
});
