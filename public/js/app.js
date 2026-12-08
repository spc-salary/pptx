import { StorageManager } from './storage.js';
import { TEMPLATE_CATEGORIES, generateTemplateLibrary } from './templates.js';
import { AIService } from './ai-service.js';
import { FileImporter } from './importers.js';
import { FileExporter } from './exporters.js';
import { PresentationEditor } from './editor.js';

const ALL_TEMPLATES = generateTemplateLibrary();
let editorInstance = null;

function showToast(msg, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = msg;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 4500);
}

function switchView(viewId) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById(viewId).classList.add('active');
}

async function openProjectInEditor(project) {
    switchView('editor-view');
    editorInstance.loadProject(project);
}

async function renderProjectsList(filter = 'all', search = '') {
    const grid = document.getElementById('projects-grid');
    let projects = await StorageManager.getAllProjects();

    if (filter === 'favorites') projects = projects.filter(p => p.favorite);
    if (search) projects = projects.filter(p => p.title.toLowerCase().includes(search.toLowerCase()));

    if (projects.length === 0) {
        grid.innerHTML = '<p style="color:var(--text-secondary);">لا توجد مشاريع محفوظة حالياً. ابدأ بإنشاء عرض جديد أو اختر قالباً!</p>';
        return;
    }

    grid.innerHTML = '';
    projects.forEach(proj => {
        const card = document.createElement('div');
        card.className = 'project-card';
        card.innerHTML = `
            <div class="tpl-preview" style="background:${proj.slides[0]?.bg || '#1e3a8a'}; color:#fff;">
                <strong>${proj.title}</strong>
                <small>${proj.slides.length} شرائح</small>
            </div>
            <div class="card-body">
                <div>
                    <h4>${proj.title}</h4>
                    <small style="color:var(--text-secondary);">آخر تعديل: ${new Date(proj.updatedAt).toLocaleDateString('ar-EG')}</small>
                </div>
                <div class="card-actions">
                    <button class="btn btn-sm btn-primary open-proj">فتح</button>
                    <button class="btn btn-sm btn-secondary fav-proj">${proj.favorite ? '⭐' : '☆'}</button>
                    <button class="btn btn-sm btn-danger del-proj"><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
        `;
        card.querySelector('.open-proj').onclick = () => openProjectInEditor(proj);
        card.querySelector('.fav-proj').onclick = async () => {
            proj.favorite = !proj.favorite;
            await StorageManager.saveProject(proj);
            renderProjectsList(filter, search);
        };
        card.querySelector('.del-proj').onclick = async () => {
            await StorageManager.deleteProject(proj.id);
            renderProjectsList(filter, search);
            showToast('تم حذف المشروع');
        };
        grid.appendChild(card);
    });
}

function renderTemplatesList(category = 'all', search = '') {
    const grid = document.getElementById('templates-grid');
    let list = ALL_TEMPLATES;
    if (category !== 'all') list = list.filter(t => t.category === category);
    if (search) list = list.filter(t => t.title.toLowerCase().includes(search.toLowerCase()));

    document.getElementById('templates-count').textContent = list.length;
    grid.innerHTML = '';

    list.forEach(tpl => {
        const card = document.createElement('div');
        card.className = 'template-card';
        card.innerHTML = `
            <div class="tpl-preview" style="background:${tpl.palette.bg}; border-bottom:4px solid ${tpl.palette.accent};">
                <span style="color:${tpl.palette.primary}; font-weight:800; font-size:1rem;">${tpl.title}</span>
                <span style="font-size:0.75rem; color:${tpl.palette.accent}; margin-top:4px;">${tpl.category}</span>
            </div>
            <div class="card-body">
                <small style="color:var(--text-secondary);">${tpl.slides.length} شرائح مصممة</small>
                <button class="btn btn-sm btn-primary w-100 use-tpl" style="margin-top:8px;">استخدام القالب</button>
            </div>
        `;
        card.querySelector('.use-tpl').onclick = async () => {
            const newProj = {
                id: `proj-${Date.now()}`,
                title: tpl.title,
                favorite: false,
                slides: JSON.parse(JSON.stringify(tpl.slides))
            };
            await StorageManager.saveProject(newProj);
            openProjectInEditor(newProj);
        };
        grid.appendChild(card);
    });
}

document.addEventListener('DOMContentLoaded', async () => {
    editorInstance = new PresentationEditor(() => {}, showToast);

    // فحص حالة الذكاء الاصطناعي
    const status = await AIService.checkStatus();
    const badge = document.getElementById('ai-status-badge');
    if (status.configured) {
        badge.className = 'badge badge-success';
        badge.textContent = `AI متصل (${status.model})`;
    } else {
        badge.className = 'badge badge-warning';
        badge.textContent = 'AI وضع تجريبي (اضبط .env)';
    }

    // تعبئة فئات القوالب
    const catSelect = document.getElementById('template-category-filter');
    TEMPLATE_CATEGORIES.forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        catSelect.appendChild(opt);
    });

    renderProjectsList();
    renderTemplatesList();

    // البحث والتصفية
    catSelect.onchange = (e) => renderTemplatesList(e.target.value, document.getElementById('global-search').value);
    document.getElementById('global-search').oninput = (e) => {
        renderTemplatesList(catSelect.value, e.target.value);
        renderProjectsList('all', e.target.value);
    };

    // الوضع الليلي واللغة
    document.getElementById('toggle-theme-btn').onclick = () => {
        const html = document.documentElement;
        html.dataset.theme = html.dataset.theme === 'dark' ? 'light' : 'dark';
    };
    document.getElementById('toggle-dir-btn').onclick = () => {
        const html = document.documentElement;
        html.dir = html.dir === 'rtl' ? 'ltr' : 'rtl';
    };

    // إنشاء عرض فارغ
    document.getElementById('btn-new-blank').onclick = async () => {
        const proj = {
            id: `proj-${Date.now()}`,
            title: 'عرض تقديمي جديد',
            favorite: false,
            slides: [{
                id: 's1', bg: '#ffffff', notes: '',
                elements: [{ id: 'e1', type: 'text', x: 80, y: 180, w: 800, h: 90, content: 'انقر مرتين لإضافة عنوان العرض', fontSize: 38, bold: true, color: '#1e3a8a', align: 'center' }]
            }]
        };
        await StorageManager.saveProject(proj);
        openProjectInEditor(proj);
    };

    // نافذة الذكاء الاصطناعي
    const aiModal = document.getElementById('ai-modal');
    document.getElementById('btn-open-ai-modal').onclick = () => aiModal.classList.remove('hidden');
    document.querySelectorAll('.close-modal').forEach(b => b.onclick = () => aiModal.classList.add('hidden'));

    document.getElementById('ai-generator-form').onsubmit = async (e) => {
        e.preventDefault();
        const btn = document.getElementById('btn-submit-ai');
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> جاري تحليل الموضوع وبناء الشرائح...';

        const params = {
            topic: document.getElementById('ai-topic').value,
            description: document.getElementById('ai-description').value,
            audience: document.getElementById('ai-audience').value,
            slideCount: document.getElementById('ai-slide-count').value,
            tone: document.getElementById('ai-tone').value,
            language: document.getElementById('ai-language').value
        };

        const result = await AIService.generateFullPresentation(params);
        if (result.warning) showToast(result.warning, 'error');
        else showToast('تم إنشاء العرض التقديمي بالذكاء الاصطناعي بنجاح!', 'success');

        const newProj = {
            id: `proj-${Date.now()}`,
            title: result.data.title,
            favorite: false,
            slides: result.data.slides
        };
        await StorageManager.saveProject(newProj);
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-bolt"></i> توليد العرض التقديمي الآن';
        aiModal.classList.add('hidden');
        openProjectInEditor(newProj);
    };

    // استيراد الملفات
    document.getElementById('btn-import-trigger').onclick = () => document.getElementById('file-import-input').click();
    document.getElementById('file-import-input').onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        try {
            showToast('جاري استيراد ومعالجة الملف...');
            const { project, warnings } = await FileImporter.importFile(file);
            warnings.forEach(w => showToast(w, 'info'));
            project.id = `proj-${Date.now()}`;
            await StorageManager.saveProject(project);
            openProjectInEditor(project);
        } catch (err) {
            showToast(`فشل الاستيراد: ${err.message}`, 'error');
        }
    };

    // العودة للرئيسية
    document.getElementById('btn-back-dash').onclick = () => {
        switchView('dashboard-view');
        renderProjectsList();
    };

    // التبويبات الجانبية في المحرر
    document.querySelectorAll('.prop-tab').forEach(tab => {
        tab.onclick = () => {
            document.querySelectorAll('.prop-tab, .prop-content').forEach(n => n.classList.remove('active'));
            tab.classList.add('active');
            document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active');
        };
    });

    // قائمة التصدير
    const exportBtn = document.getElementById('btn-export-menu');
    const exportMenu = document.getElementById('export-dropdown');
    exportBtn.onclick = () => exportMenu.classList.toggle('show');

    exportMenu.querySelectorAll('button').forEach(btn => {
        btn.onclick = async () => {
            exportMenu.classList.remove('show');
            const type = btn.dataset.export;
            const proj = editorInstance.project;
            try {
                if (type === 'pptx') {
                    showToast('جاري بناء ملف PowerPoint قابل للتحرير...');
                    await FileExporter.exportToPPTX(proj);
                    showToast('تم تصدير ملف PPTX بنجاح!', 'success');
                } else if (type === 'pdf') {
                    showToast('جاري تصدير PDF...');
                    await FileExporter.exportToPDF(proj, (c, s, i) => editorInstance.renderSlideElements(c, s, i));
                } else if (type === 'json') {
                    FileExporter.exportToJSON(proj);
                }
            } catch (err) {
                showToast(`خطأ أثناء التصدير: ${err.message}`, 'error');
            }
        };
    });
});
