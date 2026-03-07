import { MONTHS, TAG_COLORS } from '../constants.js';

export class LeftColumn {
    constructor(app, ctx, sidebarWidth) {
        this.app = app;
        this.ctx = ctx;
        this.sidebarWidth = sidebarWidth;
    }

    render() {
        const monthIdx = this.app.viewDate.getMonth();
        const year = this.app.viewDate.getFullYear();
        const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
        const topSpace = 65;
        const cellH = (this.app.renderer.height - topSpace - 20) / (daysInMonth + 2.5);

        this.drawBackgroundAndHeader(monthIdx, topSpace, cellH);

        this.ctx.save();
        this.ctx.beginPath();
        this.ctx.rect(0, topSpace + cellH * 2, this.sidebarWidth, this.app.renderer.height - topSpace - cellH * 2);
        this.ctx.clip();

        let currentY = topSpace + (cellH * 2) + this.app.renderer.sidebarScrollY;
        this.app.renderer.tagRects = [];
        this.app.renderer.scrollButtonRects = [];
        
        if (!this.app.renderer.dayTagScrolls) this.app.renderer.dayTagScrolls = {};

        this.drawDayBlocks(monthIdx, year, daysInMonth, cellH, currentY);

        this.ctx.restore();

        const maxContentHeight = currentY - this.app.renderer.sidebarScrollY - (topSpace + cellH * 2);
        const visibleHeight = this.app.renderer.height - topSpace - cellH * 2 - 20;
        this.app.renderer.maxSidebarScrollY = visibleHeight - maxContentHeight;
        if (this.app.renderer.maxSidebarScrollY > 0) this.app.renderer.maxSidebarScrollY = 0;
    }

    drawBackgroundAndHeader(monthIdx, topSpace, cellH) {
        this.ctx.fillStyle = '#fef08a';
        this.ctx.beginPath();
        this.ctx.roundRect(10, topSpace, this.sidebarWidth - 20, cellH * 2, 8);
        this.ctx.fill();

        this.ctx.fillStyle = '#000';
        this.ctx.textAlign = 'center';
        this.ctx.font = 'bold 16px sans-serif';
        this.ctx.fillText(`${MONTHS[monthIdx]} ${String(monthIdx + 1).padStart(2, '0')}/26`, this.sidebarWidth / 2, topSpace + cellH * 1.25);
    }

    drawDayBlocks(monthIdx, year, daysInMonth, cellH, startY) {
        let currentY = startY;

        for (let i = 1; i <= daysInMonth; i++) {
            const isToday = (i === this.app.currentDate.getDate() && monthIdx === this.app.currentDate.getMonth() && year === this.app.currentDate.getFullYear());

            const dayNotes = this.app.sidebarNotes.filter(n => n.year === year && n.month === monthIdx && n.day === i);
            let itemHeight = Math.max(cellH, 28); 

            const y = currentY;

            this.ctx.fillStyle = isToday ? (this.app.theme === 'light' ? '#dcfce7' : '#14532d') : (this.app.theme === 'light' ? '#f1f5f9' : '#1e293b');
            this.ctx.beginPath();
            this.ctx.roundRect(10, y + 1, this.sidebarWidth - 20, itemHeight - 2, 4);
            this.ctx.fill();

            this.ctx.strokeStyle = this.app.theme === 'light' ? '#cbd5e1' : '#334155';
            this.ctx.lineWidth = 1;
            this.ctx.stroke();

            this.ctx.fillStyle = this.app.theme === 'light' ? '#0f172a' : '#fff';
            this.ctx.font = 'bold 11px sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(i, 28, y + Math.max(cellH * 0.65, itemHeight / 2 + 3));

            this.ctx.save();
            this.ctx.beginPath();
            const clipX = 45;
            const clipW = this.sidebarWidth - clipX - 15;
            this.ctx.rect(clipX, y + 2, clipW, itemHeight - 4);
            this.ctx.clip();

            const dayKey = `${year}-${monthIdx}-${i}`;
            let currentX = clipX + (this.app.renderer.dayTagScrolls[dayKey] || 0);
            const noteY = y + Math.max(cellH * 0.65, itemHeight / 2 + 3);

            let maxScrollX = this.drawTagsForRow(dayNotes, dayKey, noteY, currentX, clipW, clipX);

            if (!this.app.renderer.dayRows) this.app.renderer.dayRows = {};
            this.app.renderer.dayRows[dayKey] = { y: y, h: itemHeight, maxScrollX: maxScrollX };

            this.ctx.restore();
            
            this.drawScrollButtons(maxScrollX, isToday, dayKey, itemHeight, y);

            currentY += itemHeight;
        }
        
        // This is a bit of a hack to effectively return the new currentY value to caller, but we don't need to return it, we just update it
        this.app.renderer.currentY = currentY; 
    }

    drawTagsForRow(dayNotes, dayKey, noteY, currentX, clipW, clipX) {
        let maxScrollX = 0;
        dayNotes.forEach((note) => {
            this.ctx.textAlign = 'left';
            this.ctx.font = 'italic 10px sans-serif';
            
            const textWidth = this.ctx.measureText(note.tag_content).width;
            const tagPadding = 8;
            const tagWidth = textWidth + tagPadding * 2;
            
            if (this.app.renderer.hoverTag && this.app.renderer.hoverTag.id === note.id) {
                this.ctx.fillStyle = '#22c55e';
            } else {
                this.ctx.fillStyle = this.app.theme === 'light' ? '#e2e8f0' : '#334155';
            }
            
            const pillHeight = 16;
            const pillY = noteY - 11;
            this.ctx.beginPath();
            this.ctx.roundRect(currentX, pillY, tagWidth, pillHeight, 8);
            this.ctx.fill();

            if (this.app.renderer.hoverTag && this.app.renderer.hoverTag.id === note.id) {
                this.ctx.fillStyle = '#ffffff';
            } else {
                this.ctx.fillStyle = this.app.theme === 'light' ? '#475569' : '#cbd5e1';
            }
            this.ctx.fillText(note.tag_content, currentX + tagPadding, noteY);
            
            this.app.renderer.tagRects.push({
                id: note.id,
                event_id: note.event_id,
                x: currentX,
                y: pillY,
                w: tagWidth,
                h: pillHeight
            });
            
            currentX += tagWidth + 6;
        });

        const totalContentWidth = currentX - (clipX + (this.app.renderer.dayTagScrolls[dayKey] || 0));
        if (totalContentWidth > clipW) {
            maxScrollX = clipW - totalContentWidth;
            if (this.app.renderer.dayTagScrolls[dayKey] < maxScrollX) {
                this.app.renderer.dayTagScrolls[dayKey] = maxScrollX;
            }
        } else {
            this.app.renderer.dayTagScrolls[dayKey] = 0;
        }

        return maxScrollX;
    }

    drawScrollButtons(maxScrollX, isToday, dayKey, itemHeight, y) {
        if (maxScrollX < 0 && this.app.renderer.hoverRowKey === dayKey) {
            const currentS = this.app.renderer.dayTagScrolls[dayKey] || 0;
            const rowBg = isToday ? (this.app.theme === 'light' ? 'rgba(220, 252, 231, 0.95)' : 'rgba(20, 83, 45, 0.95)') : (this.app.theme === 'light' ? 'rgba(241, 245, 249, 0.95)' : 'rgba(30, 41, 59, 0.95)');
            
            if (currentS < 0) {
                const lx = 35, lw = 20, lh = itemHeight - 2;
                this.ctx.fillStyle = rowBg;
                this.ctx.beginPath(); this.ctx.rect(lx, y + 1, lw, lh); this.ctx.fill();
                
                this.ctx.fillStyle = this.app.renderer.hoverScrollBtn && this.app.renderer.hoverScrollBtn.dayKey === dayKey && this.app.renderer.hoverScrollBtn.dir === 'left' ? '#22c55e' : (this.app.theme === 'light' ? '#0f172a' : '#fff');
                this.ctx.font = 'bold 14px sans-serif';
                this.ctx.textAlign = 'center';
                this.ctx.fillText('<', lx + lw/2, y + itemHeight/2 + 4);
                
                this.app.renderer.scrollButtonRects.push({ dayKey, dir: 'left', x: lx, y: y+1, w: lw, h: lh });
            }
            
            if (currentS > maxScrollX) {
                const rx = this.sidebarWidth - 30, rw = 20, rh = itemHeight - 2;
                this.ctx.fillStyle = rowBg;
                this.ctx.beginPath(); this.ctx.rect(rx, y + 1, rw, rh); this.ctx.fill();
                
                this.ctx.fillStyle = this.app.renderer.hoverScrollBtn && this.app.renderer.hoverScrollBtn.dayKey === dayKey && this.app.renderer.hoverScrollBtn.dir === 'right' ? '#22c55e' : (this.app.theme === 'light' ? '#0f172a' : '#fff');
                this.ctx.font = 'bold 14px sans-serif';
                this.ctx.textAlign = 'center';
                this.ctx.fillText('>', rx + rw/2, y + itemHeight/2 + 4);
                
                this.app.renderer.scrollButtonRects.push({ dayKey, dir: 'right', x: rx, y: y+1, w: rw, h: rh });
            }
        }
    }
}
