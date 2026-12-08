import { StorageManager } from './storage.js';
import { TEMPLATE_CATEGORIES, generateTemplateLibrary } from './templates.js';
import { PresentationGenerator } from './generator.js';
import { FileImporter } from './importers.js';
import { FileExporter } from './exporters.js';
import { PresentationEditor } from './editor.js';

const ALL_TEMPLATES = generateTemplateLibrary();
let editorInstance = null;

function showToast(msg, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    const icons = { success: 'fa-circle-check', error: 'fa-circle-exclamation', info: 'fa-circle-info', warning: 'fa-triangle-exclamation' };
    toast.className = `toast ${type}`;
    toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
    const icon = document.createElement('i'); icon.className = `fa-solid ${icons[type] || icons.info}`;
    const text = document.createElement('span'); text.textContent = msg;
    const close = document.createElement('button'); close.type = 'button'; close.className = 'toast-close'; close.setAttribute('aria-label', 'إغلاق التنبيه');
    close.innerHTML = '<i class="fa-solid fa-xmark"></i>';
    const dismiss = () => { clearTimeout(timer); toast.classList.remove('toast-visible'); toast.classList.add('toast-hiding'); setTimeout(() => toast.remove(), 220); };
    close.onclick = dismiss;
    toast.append(icon, text, close); container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('toast-visible'));
    const timer = setTimeout(dismiss, type === 'error' ? 6500 : 4200);
}

function showConfirm({ title = 'تأكيد العملية', message = 'هل تريد المتابعة؟', confirmText = 'تأكيد', cancelText = 'إلغاء', danger = true } = {}) {
    const modal = document.getElementById('confirm-modal');
    const content = modal.querySelector('.dialog-content');
    const accept = document.getElementById('confirm-accept');
    const cancel = document.getElementById('confirm-cancel');
    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-message').textContent = message;
    accept.textContent = confirmText; cancel.textContent = cancelText;
    accept.className = `btn ${danger ? 'btn-danger' : 'btn-primary'}`;
    modal.classList.remove('hidden'); document.body.classList.add('modal-open'); cancel.focus();
    return new Promise(resolve => {
        let settled = false;
        const finish = value => {
            if (settled) return; settled = true;
            modal.classList.add('hidden'); document.body.classList.remove('modal-open');
            accept.removeEventListener('click', onAccept); cancel.removeEventListener('click', onCancel);
            modal.removeEventListener('click', onBackdrop); document.removeEventListener('keydown', onKeydown);
            resolve(value);
        };
        const onAccept = () => finish(true), onCancel = () => finish(false);
        const onBackdrop = event => { if (event.target === modal) finish(false); };
        const onKeydown = event => {
            if (event.key === 'Escape') { finish(false); return; }
            if (event.key === 'Tab') {
                const first = cancel, last = accept;
                if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
                else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
            }
        };
        accept.addEventListener('click', onAccept); cancel.addEventListener('click', onCancel);
        modal.addEventListener('click', onBackdrop); document.addEventListener('keydown', onKeydown);
    });
}

function openModal(modal) {
    modal.classList.remove('hidden'); document.body.classList.add('modal-open');
    setTimeout(() => modal.querySelector('textarea, input, button, select')?.focus(), 80);
}
function closeModal(modal) {
    modal.classList.add('hidden');
    if (!document.querySelector('.modal:not(.hidden)')) document.body.classList.remove('modal-open');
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
    if (search) projects = projects.filter(p => (p.title || '').toLowerCase().includes(search.toLowerCase()));
    if (!projects.length) {
        grid.innerHTML = '<p style="color:var(--text-secondary);">لا توجد مشاريع محفوظة حالياً. أنشئ عرضاً جديداً من النص أو اختر قالباً.</p>';
        return;
    }
    grid.innerHTML = '';
    projects.forEach(proj => {
        const card = document.createElement('div');
        card.className = 'project-card';
        const preview = document.createElement('div');
        preview.className = 'tpl-preview';
        preview.style.background = proj.slides?.[0]?.bg || '#1e3a8a';
        preview.style.color = '#fff';
        const title = document.createElement('strong');
        title.textContent = proj.title || 'عرض بدون عنوان';
        const count = document.createElement('small');
        count.textContent = `${proj.slides?.length || 0} شرائح`;
        preview.append(title, count);
        const body = document.createElement('div');
        body.className = 'card-body';
        const info = document.createElement('div');
        const heading = document.createElement('h4');
        heading.textContent = proj.title || 'عرض بدون عنوان';
        const date = document.createElement('small');
        date.style.color = 'var(--text-secondary)';
        date.textContent = `آخر تعديل: ${proj.updatedAt ? new Date(proj.updatedAt).toLocaleDateString('ar-EG') : 'حديثاً'}`;
        info.append(heading, date);
        const actions = document.createElement('div');
        actions.className = 'card-actions';
        const open = document.createElement('button'); open.className = 'btn btn-sm btn-primary'; open.textContent = 'فتح';
        const fav = document.createElement('button'); fav.className = 'btn btn-sm btn-secondary'; fav.textContent = proj.favorite ? '⭐' : '☆';
        const del = document.createElement('button'); del.className = 'btn btn-sm btn-danger'; del.innerHTML = '<i class="fa-solid fa-trash"></i>';
        open.onclick = () => openProjectInEditor(proj);
        fav.onclick = async () => { proj.favorite = !proj.favorite; await StorageManager.saveProject(proj); renderProjectsList(filter, search); };
        del.onclick = async () => { if (!await showConfirm({ title: 'حذف المشروع', message: `هل أنت متأكد من حذف «${proj.title || 'عرض بدون عنوان'}»؟ لا يمكن التراجع عن هذه العملية.`, confirmText: 'حذف المشروع' })) return; await StorageManager.deleteProject(proj.id); renderProjectsList(filter, search); showToast('تم حذف المشروع بنجاح', 'success'); };
        actions.append(open, fav, del); body.append(info, actions); card.append(preview, body); grid.appendChild(card);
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
        const card = document.createElement('div'); card.className = 'template-card';
        const preview = document.createElement('div'); preview.className = 'tpl-preview';
        preview.style.background = tpl.palette.bg; preview.style.borderBottom = `4px solid ${tpl.palette.accent}`;
        const title = document.createElement('span'); title.textContent = tpl.title; title.style.cssText = `color:${tpl.palette.primary};font-weight:800;font-size:1rem`;
        const categoryLabel = document.createElement('span'); categoryLabel.textContent = tpl.category; categoryLabel.style.cssText = `font-size:.75rem;color:${tpl.palette.accent};margin-top:4px`;
        preview.append(title, categoryLabel);
        const body = document.createElement('div'); body.className = 'card-body';
        const count = document.createElement('small'); count.textContent = `${tpl.slides.length} شرائح مصممة`;
        const use = document.createElement('button'); use.className = 'btn btn-sm btn-primary w-100'; use.style.marginTop = '8px'; use.textContent = 'استخدام القالب';
        use.onclick = async () => {
            const project = { id: `proj-${Date.now()}`, title: tpl.title, favorite: false, slides: JSON.parse(JSON.stringify(tpl.slides)) };
            await StorageManager.saveProject(project); openProjectInEditor(project);
        };
        body.append(count, use); card.append(preview, body); grid.appendChild(card);
    });
}

function createAutomaticPresentation(text) {
    const project = PresentationGenerator.generate(text, 0);
    return project;
}

document.addEventListener('DOMContentLoaded', async () => {
    editorInstance = new PresentationEditor(() => {}, showToast);

    const catSelect = document.getElementById('template-category-filter');
    TEMPLATE_CATEGORIES.forEach(cat => { const opt = document.createElement('option'); opt.value = cat; opt.textContent = cat; catSelect.appendChild(opt); });
    renderProjectsList(); renderTemplatesList();

    catSelect.onchange = e => renderTemplatesList(e.target.value, document.getElementById('templates-search').value);
    document.getElementById('templates-search').oninput = e => renderTemplatesList(catSelect.value, e.target.value);
    document.getElementById('global-search').oninput = e => renderProjectsList('all', e.target.value);
    const openTemplates = () => { switchView('templates-view'); document.getElementById('templates-search').value = ''; catSelect.value = 'all'; renderTemplatesList(); };
    document.getElementById('btn-open-templates').onclick = openTemplates;
    document.getElementById('btn-open-templates').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openTemplates(); } };
    document.getElementById('btn-back-templates').onclick = () => { switchView('dashboard-view'); renderProjectsList(); };
    document.querySelectorAll('[data-proj-filter]').forEach(tab => tab.onclick = () => {
        document.querySelectorAll('[data-proj-filter]').forEach(item => item.classList.remove('active'));
        tab.classList.add('active');
        renderProjectsList(tab.dataset.projFilter, document.getElementById('global-search').value);
    });

    document.getElementById('toggle-theme-btn').onclick = () => { const html = document.documentElement; html.dataset.theme = html.dataset.theme === 'dark' ? 'light' : 'dark'; };
    document.getElementById('toggle-dir-btn').onclick = () => { const html = document.documentElement; html.dir = html.dir === 'rtl' ? 'ltr' : 'rtl'; };

    document.getElementById('btn-new-blank').onclick = async () => {
        const project = { id: `proj-${Date.now()}`, title: 'عرض تقديمي جديد', favorite: false, slides: [{ id: 's1', bg: '#ffffff', notes: '', elements: [{ id: 'e1', type: 'text', x: 80, y: 180, w: 800, h: 90, content: 'انقر مرتين لإضافة عنوان العرض', fontSize: 38, bold: true, color: '#1e3a8a', align: 'center' }] }] };
        await StorageManager.saveProject(project); openProjectInEditor(project);
    };

    const autoModal = document.getElementById('auto-modal');
    document.getElementById('btn-open-auto-modal').onclick = () => openModal(autoModal);
    document.querySelectorAll('.close-modal').forEach(button => button.onclick = () => closeModal(autoModal));
    autoModal.addEventListener('click', event => { if (event.target === autoModal) closeModal(autoModal); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && !autoModal.classList.contains('hidden')) closeModal(autoModal); });
    document.getElementById('auto-generator-form').onsubmit = async event => {
        event.preventDefault();
        const button = document.getElementById('btn-create-auto');
        const source = document.getElementById('source-text').value.trim();
        if (!source) return showToast('ألصق النص أولاً لإنشاء العرض.', 'error');
        button.disabled = true;
        button.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> جاري تحليل النص وتصميم الشرائح...';
        try {
            await new Promise(resolve => setTimeout(resolve, 80));
            const project = createAutomaticPresentation(source);
            await StorageManager.saveProject(project);
            closeModal(autoModal);
            document.getElementById('source-text').value = '';
            await openProjectInEditor(project);
            showToast(`تم إنشاء ${project.slides.length} شرائح تلقائياً. يمكنك إعادة التصميم متى شئت.`, 'success');
        } catch (error) {
            showToast(error.message || 'تعذر إنشاء العرض.', 'error');
        } finally {
            button.disabled = false;
            button.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> إنشاء العرض تلقائياً';
        }
    };

    document.getElementById('btn-regenerate-design').onclick = async () => {
        if (!editorInstance?.project) return;
        if (!editorInstance.project.sourceText && !await showConfirm({ title: 'إعادة إنشاء التصميم', message: 'هذا العرض ليس منشأً من النص التلقائي. سيتم بناء نسخة جديدة من النصوص الموجودة في شرائحه. هل تريد المتابعة؟', confirmText: 'متابعة', danger: false })) return;
        try {
            const next = PresentationGenerator.regenerate(editorInstance.project);
            await StorageManager.saveProject(next);
            editorInstance.loadProject(next);
            showToast(`تمت إعادة إنشاء العرض بتصميم «${next.themeName}»`, 'success');
        } catch (error) { showToast(error.message || 'تعذرت إعادة التصميم.', 'error'); }
    };

    document.getElementById('btn-import-trigger').onclick = () => document.getElementById('file-import-input').click();
    document.getElementById('file-import-input').onchange = async e => {
        const file = e.target.files[0]; if (!file) return;
        try {
            showToast('جاري استيراد ومعالجة الملف...');
            const { project, warnings } = await FileImporter.importFile(file);
            warnings.forEach(w => showToast(w, 'info'));
            project.id = `proj-${Date.now()}`;
            await StorageManager.saveProject(project); openProjectInEditor(project);
        } catch (error) { showToast(`فشل الاستيراد: ${error.message}`, 'error'); }
        finally { e.target.value = ''; }
    };

    document.getElementById('btn-back-dash').onclick = () => { switchView('dashboard-view'); renderProjectsList(); };
    document.querySelectorAll('.prop-tab').forEach(tab => tab.onclick = () => {
        document.querySelectorAll('.prop-tab, .prop-content').forEach(node => node.classList.remove('active'));
        tab.classList.add('active'); document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active');
    });

    const exportBtn = document.getElementById('btn-export-menu');
    const exportMenu = document.getElementById('export-dropdown');
    exportBtn.onclick = () => exportMenu.classList.toggle('show');
    exportMenu.querySelectorAll('button').forEach(button => button.onclick = async () => {
        exportMenu.classList.remove('show');
        const type = button.dataset.export; const project = editorInstance.project;
        try {
            if (type === 'pptx') { showToast('جاري بناء ملف PowerPoint قابل للتحرير...'); await FileExporter.exportToPPTX(project); showToast('تم تصدير ملف PPTX بنجاح!', 'success'); }
            else if (type === 'pdf') { showToast('جاري تصدير PDF...'); await FileExporter.exportToPDF(project, (container, slide) => editorInstance.renderSlideElements(container, slide, false)); }
            else if (type === 'json') FileExporter.exportToJSON(project);
        } catch (error) { showToast(`خطأ أثناء التصدير: ${error.message}`, 'error'); }
    });
});
