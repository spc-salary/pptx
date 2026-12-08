export const FileExporter = {
    // تحويل البكسل (من لوحة 960x540) إلى إنش (10 x 5.625)
    pxToInchX: (px) => Number(((px / 960) * 10).toFixed(2)),
    pxToInchY: (px) => Number(((px / 540) * 5.625).toFixed(2)),

    async exportToPPTX(project) {
        const pptx = new PptxGenJS();
        pptx.layout = 'LAYOUT_16x9';
        pptx.title = project.title;

        for (const slideData of project.slides) {
            const slide = pptx.addSlide();
            
            // خلفية الشريحة
            if (slideData.bg) {
                slide.background = { color: slideData.bg.replace('#', '') };
            }

            // ملاحظات المقدم
            if (slideData.notes) {
                slide.addNotes(slideData.notes);
            }

            for (const el of slideData.elements) {
                const x = this.pxToInchX(el.x);
                const y = this.pxToInchY(el.y);
                const w = this.pxToInchX(el.w);
                const h = this.pxToInchY(el.h);

                if (el.type === 'text') {
                    slide.addText(el.content || '', {
                        x, y, w, h,
                        fontSize: Math.round((el.fontSize || 20) * 0.75),
                        color: (el.color || '#000000').replace('#', ''),
                        bold: Boolean(el.bold),
                        italic: Boolean(el.italic),
                        align: el.align || 'right',
                        valign: 'top',
                        rtlMode: true
                    });
                } else if (el.type === 'shape') {
                    slide.addShape(pptx.ShapeType.rect, {
                        x, y, w, h,
                        fill: { color: (el.bgColor || '#2563eb').replace('#', '') }
                    });
                } else if (el.type === 'image' && el.src) {
                    slide.addImage({
                        data: el.src,
                        x, y, w, h
                    });
                } else if (el.type === 'chart' && el.chartData) {
                    const chartType = el.chartType === 'pie' ? pptx.ChartType.pie :
                                      el.chartType === 'line' ? pptx.ChartType.line : pptx.ChartType.bar;
                    slide.addChart(chartType, [{
                        name: el.chartData.label || 'البيانات',
                        labels: el.chartData.labels,
                        values: el.chartData.values
                    }], { x, y, w, h, showLegend: true });
                } else if (el.type === 'table' && el.tableData) {
                    slide.addTable(el.tableData, {
                        x, y, w,
                        border: { pt: 1, color: 'CBD5E1' },
                        fill: { color: 'F8FAFC' },
                        fontSize: 12,
                        align: 'right'
                    });
                }
            }
        }

        await pptx.writeFile({ fileName: `${project.title || 'presentation'}.pptx` });
    },

    async exportToPDF(project, renderSlideCallback) {
        const container = document.createElement('div');
        container.style.width = '960px';

        for (const slide of project.slides) {
            const slideDiv = document.createElement('div');
            slideDiv.style.width = '960px';
            slideDiv.style.height = '540px';
            slideDiv.style.position = 'relative';
            slideDiv.style.background = slide.bg || '#ffffff';
            slideDiv.style.pageBreakAfter = 'always';
            renderSlideCallback(slideDiv, slide, false);
            container.appendChild(slideDiv);
        }

        const opt = {
            margin: 0,
            filename: `${project.title || 'presentation'}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: 'px', format: [960, 540], orientation: 'landscape' }
        };

        await html2pdf().set(opt).from(container).save();
    },

    exportToJSON(project) {
        const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${project.title || 'project'}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }
};
