import { PresentationGenerator } from './generator.js';

export const FileImporter = {
    async importFile(file) {
        const ext = file.name.split('.').pop().toLowerCase();
        const warnings = [];

        if (ext === 'json') {
            const text = await file.text();
            return { project: JSON.parse(text), warnings };
        }

        if (ext === 'pptx') {
            return await this.parsePPTX(file, warnings);
        }

        if (ext === 'docx') {
            const arrayBuffer = await file.arrayBuffer();
            const result = await mammoth.extractRawText({ arrayBuffer });
            const project = PresentationGenerator.generate(result.value, 0);
            project.title = file.name.replace(/\.[^/.]+$/, '') || project.title;
            return { project, warnings };
        }

        if (ext === 'pdf') {
            const arrayBuffer = await file.arrayBuffer();
            pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
            const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
            const slides = [];
            for (let i = 1; i <= pdf.numPages; i++) {
                const page = await pdf.getPage(i);
                const content = await page.getTextContent();
                const pageText = content.items.map(item => item.str).join(' ');
                slides.push({
                    id: `pdf-s-${i}`, bg: '#ffffff', notes: `مستورد من صفحة PDF رقم ${i}`,
                    elements: [
                        { id: `el-${i}-1`, type: 'text', x: 60, y: 40, w: 840, h: 50, content: `شريحة ${i}`, fontSize: 26, bold: true, color: '#1e3a8a', align: 'right' },
                        { id: `el-${i}-2`, type: 'text', x: 60, y: 110, w: 840, h: 380, content: pageText || 'صفحة بدون نص قابل للاستخراج', fontSize: 18, color: '#0f172a', align: 'right' }
                    ]
                });
            }
            return { project: { title: file.name.replace('.pdf', ''), slides }, warnings };
        }

        if (ext === 'txt') {
            const text = await file.text();
            const project = PresentationGenerator.generate(text, 0);
            project.title = file.name.replace(/\.[^/.]+$/, '') || project.title;
            return { project, warnings };
        }

        throw new Error('صيغة الملف غير مدعومة.');
    },

    async parsePPTX(file, warnings) {
        const zip = await JSZip.loadAsync(file);
        const slideFiles = Object.keys(zip.files)
            .filter(name => /^ppt\/slides\/slide\d+\.xml$/.test(name))
            .sort((a, b) => {
                const numA = parseInt(a.match(/\d+/)[0]);
                const numB = parseInt(b.match(/\d+/)[0]);
                return numA - numB;
            });

        if (slideFiles.length === 0) throw new Error('لم يتم العثور على شرائح صالحة داخل ملف PPTX.');

        warnings.push('تم استخراج النصوص والهيكل الأساسي. الحركات الانتقالية المعقدة والرسوم ثلاثية الأبعاد في PowerPoint يتم تحويلها لعناصر ثابتة قابلة للتحرير.');

        const slides = [];
        for (let i = 0; i < slideFiles.length; i++) {
            const xmlText = await zip.files[slideFiles[i]].async('text');
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(xmlText, 'application/xml');
            const textNodes = Array.from(xmlDoc.getElementsByTagName('a:t'));
            const extractedLines = textNodes.map(n => n.textContent).filter(t => t.trim().length > 0);

            const title = extractedLines[0] || `شريحة ${i + 1}`;
            const body = extractedLines.slice(1).join('\n') || '';

            slides.push({
                id: `pptx-s-${i + 1}`,
                bg: '#ffffff',
                notes: '',
                elements: [
                    { id: `p-el-${i}-1`, type: 'text', x: 60, y: 45, w: 840, h: 65, content: title, fontSize: 32, bold: true, color: '#1e3a8a', align: 'right' },
                    { id: `p-el-${i}-2`, type: 'text', x: 60, y: 130, w: 840, h: 350, content: body, fontSize: 20, color: '#0f172a', align: 'right' }
                ]
            });
        }

        return {
            project: { title: file.name.replace('.pptx', ''), slides },
            warnings
        };
    },

    textToSlidesProject(filename, rawText) {
        const paragraphs = rawText.split(/\n\s*\n/).filter(p => p.trim().length > 0);
        const slides = [];
        for (let i = 0; i < paragraphs.length; i += 2) {
            slides.push({
                id: `txt-s-${i}`,
                bg: '#ffffff',
                notes: '',
                elements: [
                    { id: `t-el-${i}-1`, type: 'text', x: 60, y: 45, w: 840, h: 60, content: paragraphs[i].slice(0, 80), fontSize: 28, bold: true, color: '#1e3a8a', align: 'right' },
                    { id: `t-el-${i}-2`, type: 'text', x: 60, y: 120, w: 840, h: 360, content: paragraphs[i + 1] || paragraphs[i], fontSize: 20, color: '#0f172a', align: 'right' }
                ]
            });
        }
        return {
            title: filename.replace(/\.[^/.]+$/, ''),
            slides: slides.length ? slides : [{ id: 's1', bg: '#ffffff', notes: '', elements: [] }]
        };
    }
};
