import { StorageManager } from './storage.js';

export class PresentationEditor {
    constructor(onUpdateCallback, showToast) {
        this.project = null;
        this.currentSlideIndex = 0;
        this.selectedElementId = null;
        this.history = [];
        this.redoStack = [];
        this.onUpdate = onUpdateCallback;
        this.showToast = showToast;
        this.presSlideIndex = 0;

        this.bindEvents();
    }

    loadProject(project) {
        this.project = JSON.parse(JSON.stringify(project));
        if (!this.project.slides || this.project.slides.length === 0) {
            this.project.slides = [{ id: 's1', bg: '#ffffff', notes: '', elements: [] }];
        }
        this.currentSlideIndex = 0;
        this.selectedElementId = null;
        this.history = [];
        this.redoStack = [];
        document.getElementById('project-title-input').value = this.project.title;
        this.renderAll();
    }

    pushHistory() {
        this.history.push(JSON.stringify(this.project));
        if (this.history.length > 30) this.history.shift();
        this.redoStack = [];
        this.autoSave();
    }

    undo() {
        if (this.history.length === 0) return;
        this.redoStack.push(JSON.stringify(this.project));
        this.project = JSON.parse(this.history.pop());
        this.renderAll();
    }

    redo() {
        if (this.redoStack.length === 0) return;
        this.history.push(JSON.stringify(this.project));
        this.project = JSON.parse(this.redoStack.pop());
        this.renderAll();
    }

    async autoSave() {
        const indicator = document.getElementById('save-status');
        indicator.textContent = 'جاري الحفظ...';
        await StorageManager.saveProject(this.project);
        indicator.textContent = 'تم الحفظ تلقائياً ✓';
    }

    getCurrentSlide() {
        return this.project.slides[this.currentSlideIndex];
    }

    renderAll() {
        this.renderThumbnails();
        this.renderCanvas();
        this.updatePropertiesPanel();
    }

    renderThumbnails() {
        const list = document.getElementById('slides-list');
        document.getElementById('slide-counter').textContent = this.project.slides.length;
        list.innerHTML = '';

        this.project.slides.forEach((slide, idx) => {
            const item = document.createElement('div');
            item.className = `thumb-item ${idx === this.currentSlideIndex ? 'active' : ''}`;
            item.draggable = true;
            item.innerHTML = `
                <div style="height:95px; background:${slide.bg || '#fff'}; border-radius:4px; padding:6px; overflow:hidden; font-size:10px; color:#334155;">
                    <strong>شريحة ${idx + 1}</strong>
                    <div style="margin-top:4px; opacity:0.8;">${slide.elements[0]?.content?.slice(0, 45) || 'شريحة فارغة'}</div>
                </div>
                <div class="thumb-actions">
                    <span>#${idx + 1}</span>
                    <div>
                        <button class="btn-icon dup-slide" title="تكرار"><i class="fa-regular fa-copy"></i></button>
                        <button class="btn-icon del-slide" title="حذف"><i class="fa-solid fa-trash"></i></button>
                    </div>
                </div>
            `;

            item.onclick = (e) => {
                if (e.target.closest('.dup-slide')) {
                    this.pushHistory();
                    const copy = JSON.parse(JSON.stringify(slide));
                    copy.id = `s-${Date.now()}`;
                    this.project.slides.splice(idx + 1, 0, copy);
                    this.currentSlideIndex = idx + 1;
                    this.renderAll();
                    return;
                }
                if (e.target.closest('.del-slide')) {
                    if (this.project.slides.length <= 1) return this.showToast('لا يمكن حذف الشريحة الوحيدة', 'error');
                    this.pushHistory();
                    this.project.slides.splice(idx, 1);
                    this.currentSlideIndex = Math.max(0, idx - 1);
                    this.renderAll();
                    return;
                }
                this.currentSlideIndex = idx;
                this.selectedElementId = null;
                this.renderAll();
            };

            // السحب والإفلات لإعادة ترتيب الشرائح
            item.ondragstart = (e) => e.dataTransfer.setData('text/plain', idx);
            item.ondragover = (e) => e.preventDefault();
            item.ondrop = (e) => {
                e.preventDefault();
                const fromIdx = Number(e.dataTransfer.getData('text/plain'));
                if (fromIdx === idx) return;
                this.pushHistory();
                const [moved] = this.project.slides.splice(fromIdx, 1);
                this.project.slides.splice(idx, 0, moved);
                this.currentSlideIndex = idx;
                this.renderAll();
            };

            list.appendChild(item);
        });
    }

    renderCanvas() {
        const canvas = document.getElementById('slide-canvas');
        const slide = this.getCurrentSlide();
        document.getElementById('speaker-notes-input').value = slide.notes || '';
        document.getElementById('slide-bg-color').value = slide.bg || '#ffffff';
        this.renderSlideElements(canvas, slide, true);
    }

    renderSlideElements(container, slide, interactive = true) {
        container.innerHTML = '';
        container.style.background = slide.bg || '#ffffff';

        slide.elements.forEach(el => {
            const div = document.createElement('div');
            div.className = `slide-element ${interactive && el.id === this.selectedElementId ? 'selected' : ''}`;
            div.style.left = `${el.x}px`;
            div.style.top = `${el.y}px`;
            div.style.width = `${el.w}px`;
            div.style.height = `${el.h}px`;

            if (el.type === 'text') {
                div.style.fontSize = `${el.fontSize || 20}px`;
                div.style.color = el.color || '#0f172a';
                div.style.fontWeight = el.bold ? 'bold' : 'normal';
                div.style.fontStyle = el.italic ? 'italic' : 'normal';
                div.style.textAlign = el.align || 'right';
                div.style.whiteSpace = 'pre-wrap';
                div.textContent = el.content;

                if (interactive) {
                    div.ondblclick = () => {
                        div.contentEditable = true;
                        div.focus();
                    };
                    div.onblur = () => {
                        div.contentEditable = false;
                        if (el.content !== div.textContent) {
                            this.pushHistory();
                            el.content = div.textContent;
                            this.renderThumbnails();
                        }
                    };
                }
            } else if (el.type === 'shape') {
                div.style.background = el.bgColor || '#2563eb';
                div.style.borderRadius = '6px';
            } else if (el.type === 'image') {
                const img = document.createElement('img');
                img.src = el.src;
                img.style.width = '100%';
                img.style.height = '100%';
                img.style.objectFit = 'contain';
                img.draggable = false;
                div.appendChild(img);
            } else if (el.type === 'chart') {
                const cvs = document.createElement('canvas');
                div.appendChild(cvs);
                setTimeout(() => {
                    new Chart(cvs, {
                        type: el.chartType || 'bar',
                        data: {
                            labels: el.chartData.labels,
                            datasets: [{
                                label: el.chartData.label,
                                data: el.chartData.values,
                                backgroundColor: ['#2563eb', '#10b981', '#f59e0b', '#8b5cf6']
                            }]
                        },
                        options: { responsive: true, maintainAspectRatio: false }
                    });
                }, 0);
            } else if (el.type === 'table') {
                const table = document.createElement('table');
                table.style.width = '100%';
                table.style.height = '100%';
                table.style.borderCollapse = 'collapse';
                (el.tableData || []).forEach((row, rIdx) => {
                    const tr = document.createElement('tr');
                    row.forEach(cell => {
                        const td = document.createElement(rIdx === 0 ? 'th' : 'td');
                        td.textContent = cell;
                        td.style.border = '1px solid #cbd5e1';
                        td.style.padding = '6px';
                        td.style.background = rIdx === 0 ? '#e2e8f0' : '#ffffff';
                        tr.appendChild(td);
                    });
                    table.appendChild(tr);
                });
                div.appendChild(table);
            }

            if (interactive) {
                div.onmousedown = (e) => {
                    if (div.contentEditable === 'true') return;
                    e.stopPropagation();
                    this.selectedElementId = el.id;
                    this.updatePropertiesPanel();
                    document.querySelectorAll('.slide-element').forEach(n => n.classList.remove('selected'));
                    div.classList.add('selected');

                    const startX = e.clientX;
                    const startY = e.clientY;
                    const origX = el.x;
                    const origY = el.y;

                    const onMove = (moveEvt) => {
                        el.x = Math.max(0, Math.min(960 - el.w, origX + (moveEvt.clientX - startX)));
                        el.y = Math.max(0, Math.min(540 - el.h, origY + (moveEvt.clientY - startY)));
                        div.style.left = `${el.x}px`;
                        div.style.top = `${el.y}px`;
                    };
                    const onUp = () => {
                        window.removeEventListener('mousemove', onMove);
                        window.removeEventListener('mouseup', onUp);
                        this.pushHistory();
                    };
                    window.addEventListener('mousemove', onMove);
                    window.addEventListener('mouseup', onUp);
                };

                // مقبض تغيير الحجم
                if (el.id === this.selectedElementId) {
                    const handle = document.createElement('div');
                    handle.className = 'resize-handle';
                    handle.onmousedown = (e) => {
                        e.stopPropagation();
                        const startX = e.clientX;
                        const startY = e.clientY;
                        const origW = el.w;
                        const origH = el.h;
                        const onResize = (rEvt) => {
                            el.w = Math.max(40, origW - (rEvt.clientX - startX));
                            el.h = Math.max(30, origH + (rEvt.clientY - startY));
                            div.style.width = `${el.w}px`;
                            div.style.height = `${el.h}px`;
                        };
                        const onUp = () => {
                            window.removeEventListener('mousemove', onResize);
                            window.removeEventListener('mouseup', onUp);
                            this.pushHistory();
                        };
                        window.addEventListener('mousemove', onResize);
                        window.addEventListener('mouseup', onUp);
                    };
                    div.appendChild(handle);
                }
            }

            container.appendChild(div);
        });
    }

    updatePropertiesPanel() {
        const panel = document.getElementById('element-properties');
        const slide = this.getCurrentSlide();
        const el = slide.elements.find(e => e.id === this.selectedElementId);
        if (!el) {
            panel.classList.add('hidden');
            return;
        }
        panel.classList.remove('hidden');
        document.getElementById('prop-font-size').value = el.fontSize || 24;
        document.getElementById('prop-color').value = el.color || '#0f172a';
        document.getElementById('prop-bg-color').value = el.bgColor || '#ffffff';
    }

    bindEvents() {
        document.getElementById('slide-canvas').onmousedown = () => {
            this.selectedElementId = null;
            this.renderCanvas();
            this.updatePropertiesPanel();
        };

        document.getElementById('project-title-input').onchange = (e) => {
            this.project.title = e.target.value;
            this.autoSave();
        };

        document.getElementById('speaker-notes-input').oninput = (e) => {
            this.getCurrentSlide().notes = e.target.value;
            this.autoSave();
        };

        document.getElementById('btn-undo').onclick = () => this.undo();
        document.getElementById('btn-redo').onclick = () => this.redo();

        document.getElementById('btn-add-slide').onclick = () => {
            this.pushHistory();
            this.project.slides.push({
                id: `s-${Date.now()}`,
                bg: this.getCurrentSlide().bg || '#ffffff',
                notes: '',
                elements: [
                    { id: `el-${Date.now()}-1`, type: 'text', x: 60, y: 40, w: 840, h: 60, content: 'عنوان الشريحة الجديدة', fontSize: 32, bold: true, color: '#1e3a8a', align: 'right' },
                    { id: `el-${Date.now()}-2`, type: 'text', x: 60, y: 120, w: 840, h: 300, content: 'انقر مرتين لتعديل النص...', fontSize: 22, color: '#0f172a', align: 'right' }
                ]
            });
            this.currentSlideIndex = this.project.slides.length - 1;
            this.renderAll();
        };

        document.getElementById('btn-add-text').onclick = () => {
            this.pushHistory();
            const id = `el-${Date.now()}`;
            this.getCurrentSlide().elements.push({
                id, type: 'text', x: 200, y: 200, w: 400, h: 80, content: 'مربع نص جديد (انقر مرتين للتحرير)', fontSize: 24, color: '#0f172a', align: 'right'
            });
            this.selectedElementId = id;
            this.renderAll();
        };

        document.getElementById('btn-add-shape').onclick = () => {
            this.pushHistory();
            const id = `el-${Date.now()}`;
            this.getCurrentSlide().elements.push({
                id, type: 'shape', x: 350, y: 180, w: 220, h: 140, bgColor: '#2563eb'
            });
            this.selectedElementId = id;
            this.renderAll();
        };

        document.getElementById('btn-add-image').onclick = () => document.getElementById('image-upload-input').click();
        document.getElementById('image-upload-input').onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
                this.pushHistory();
                const id = `el-${Date.now()}`;
                this.getCurrentSlide().elements.push({
                    id, type: 'image', x: 250, y: 120, w: 360, h: 260, src: reader.result
                });
                this.selectedElementId = id;
                this.renderAll();
            };
            reader.readAsDataURL(file);
        };

        document.getElementById('btn-add-chart').onclick = () => {
            this.pushHistory();
            const id = `el-${Date.now()}`;
            this.getCurrentSlide().elements.push({
                id, type: 'chart', x: 220, y: 120, w: 500, h: 320, chartType: 'bar',
                chartData: { labels: ['يناير', 'فبراير', 'مارس', 'أبريل'], values: [40, 65, 80, 95], label: 'نمو المبيعات' }
            });
            this.selectedElementId = id;
            this.renderAll();
        };

        document.getElementById('btn-add-table').onclick = () => {
            this.pushHistory();
            const id = `el-${Date.now()}`;
            this.getCurrentSlide().elements.push({
                id, type: 'table', x: 180, y: 150, w: 600, h: 220,
                tableData: [
                    ['البند', 'الربع الأول', 'الربع الثاني', 'النسبة'],
                    ['الإيرادات', '120,000', '155,000', '+29%'],
                    ['المصروفات', '45,000', '48,000', '+6%']
                ]
            });
            this.selectedElementId = id;
            this.renderAll();
        };

        // أدوات الخصائص
        const modifySelected = (fn) => {
            const el = this.getCurrentSlide().elements.find(e => e.id === this.selectedElementId);
            if (!el) return;
            this.pushHistory();
            fn(el);
            this.renderAll();
        };

        document.getElementById('prop-font-size').onchange = (e) => modifySelected(el => el.fontSize = Number(e.target.value));
        document.getElementById('prop-color').oninput = (e) => modifySelected(el => el.color = e.target.value);
        document.getElementById('prop-bg-color').oninput = (e) => modifySelected(el => el.bgColor = e.target.value);
        document.getElementById('prop-bold').onclick = () => modifySelected(el => el.bold = !el.bold);
        document.getElementById('prop-italic').onclick = () => modifySelected(el => el.italic = !el.italic);
        document.getElementById('prop-align-right').onclick = () => modifySelected(el => el.align = 'right');
        document.getElementById('prop-align-center').onclick = () => modifySelected(el => el.align = 'center');
        document.getElementById('prop-align-left').onclick = () => modifySelected(el => el.align = 'left');

        document.getElementById('prop-bring-front').onclick = () => {
            const slide = this.getCurrentSlide();
            const index = slide.elements.findIndex(el => el.id === this.selectedElementId);
            if (index < 0 || index === slide.elements.length - 1) return;
            this.pushHistory();
            const [element] = slide.elements.splice(index, 1);
            slide.elements.push(element);
            this.renderAll();
        };
        document.getElementById('prop-send-back').onclick = () => {
            const slide = this.getCurrentSlide();
            const index = slide.elements.findIndex(el => el.id === this.selectedElementId);
            if (index <= 0) return;
            this.pushHistory();
            const [element] = slide.elements.splice(index, 1);
            slide.elements.unshift(element);
            this.renderAll();
        };

        document.getElementById('slide-layout-select').onchange = (event) => {
            const slide = this.getCurrentSlide();
            const textElements = slide.elements.filter(el => el.type === 'text');
            if (!textElements.length) return this.showToast('أضف نصاً إلى الشريحة أولاً لتطبيق التخطيط.', 'info');
            this.pushHistory();
            const layout = event.target.value;
            slide.layout = layout;
            const title = textElements[0];
            Object.assign(title, { x: 60, y: 35, w: 840, h: 65, fontSize: Math.max(title.fontSize || 28, 28), bold: true, align: 'right' });
            const body = textElements.slice(1);
            if (layout === 'title') {
                Object.assign(title, { x: 80, y: 145, w: 800, h: 100, fontSize: 42, align: 'center' });
                body.forEach(el => Object.assign(el, { x: 100, y: 280, w: 760, h: 110, align: 'center' }));
            } else if (layout === 'two-col') {
                body.forEach((el, i) => Object.assign(el, { x: i % 2 ? 500 : 60, y: 145 + Math.floor(i / 2) * 155, w: 400, h: 135 }));
            } else if (layout === 'kpi') {
                body.forEach((el, i) => Object.assign(el, { x: 60 + (i % 3) * 285, y: 175 + Math.floor(i / 3) * 175, w: 250, h: 145, fontSize: 24, bold: true, align: 'center' }));
            } else if (layout === 'timeline') {
                body.forEach((el, i) => Object.assign(el, { x: 55 + i * (800 / Math.max(body.length, 1)), y: 220, w: Math.max(130, 760 / Math.max(body.length, 1)), h: 150, align: 'center' }));
            } else {
                body.forEach((el, i) => Object.assign(el, { x: 75, y: 125 + i * (350 / Math.max(body.length, 1)), w: 810, h: Math.max(65, 320 / Math.max(body.length, 1)) }));
            }
            this.renderAll();
            this.showToast('تم تطبيق تخطيط الشريحة.', 'success');
        };

        document.getElementById('prop-delete-el').onclick = () => {
            const slide = this.getCurrentSlide();
            this.pushHistory();
            slide.elements = slide.elements.filter(e => e.id !== this.selectedElementId);
            this.selectedElementId = null;
            this.renderAll();
        };

        document.getElementById('slide-bg-color').oninput = (e) => {
            this.getCurrentSlide().bg = e.target.value;
            this.renderCanvas();
            this.autoSave();
        };

        document.getElementById('btn-apply-bg-all').onclick = () => {
            this.pushHistory();
            const bg = this.getCurrentSlide().bg;
            this.project.slides.forEach(s => s.bg = bg);
            this.renderAll();
            this.showToast('تم تطبيق الخلفية على جميع الشرائح', 'success');
        };

        // وضع التقديم ملء الشاشة
        document.getElementById('btn-present-mode').onclick = () => this.startPresentation();
        document.getElementById('pres-exit').onclick = () => this.exitPresentation();
        document.getElementById('pres-next').onclick = () => this.navigatePresentation(1);
        document.getElementById('pres-prev').onclick = () => this.navigatePresentation(-1);
        document.getElementById('pres-toggle-notes').onclick = () => {
            document.getElementById('pres-notes-drawer').classList.toggle('hidden');
        };

        window.addEventListener('keydown', (e) => {
            if (!document.getElementById('presentation-overlay').classList.contains('hidden')) {
                if (e.key === 'ArrowLeft' || e.key === ' ') this.navigatePresentation(1);
                if (e.key === 'ArrowRight') this.navigatePresentation(-1);
                if (e.key === 'Escape') this.exitPresentation();
            }
        });
    }

    startPresentation() {
        this.presSlideIndex = this.currentSlideIndex;
        const overlay = document.getElementById('presentation-overlay');
        overlay.classList.remove('hidden');
        if (overlay.requestFullscreen) overlay.requestFullscreen().catch(() => {});
        this.renderPresentationSlide();
    }

    exitPresentation() {
        document.getElementById('presentation-overlay').classList.add('hidden');
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    }

    navigatePresentation(dir) {
        const next = this.presSlideIndex + dir;
        if (next >= 0 && next < this.project.slides.length) {
            this.presSlideIndex = next;
            this.renderPresentationSlide();
        }
    }

    renderPresentationSlide() {
        const slide = this.project.slides[this.presSlideIndex];
        const stage = document.getElementById('present-stage');
        this.renderSlideElements(stage, slide, false);
        document.getElementById('pres-counter').textContent = `${this.presSlideIndex + 1} / ${this.project.slides.length}`;
        document.getElementById('pres-notes-drawer').textContent = slide.notes || 'لا توجد ملاحظات لهذه الشريحة';
    }
}
