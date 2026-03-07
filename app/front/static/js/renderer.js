import { MONTHS, TAG_COLORS } from './constants.js';

export class CalendarRenderer {
    constructor(app, canvas, ctx) {
        this.app = app;
        this.canvas = canvas;
        this.ctx = ctx;
        this.container = document.getElementById('canvas-container');

        this.dpr = window.devicePixelRatio || 1;
        this.width = 0;
        this.height = 0;

        this.sidebarWidth = 280;
        this.sidebarScrollY = 0;
        this.maxSidebarScrollY = 0;
        
        this.clickTimer = null;
        this.hoverTag = null;
        this.tagRects = [];
        this.hoverRowKey = null;
        this.scrollButtonRects = [];
        this.hoverScrollBtn = null;
        this.dayTagScrolls = {};
        this.dayRows = {};

        this.setupEventListeners();
        this.resize();
    }

    setupEventListeners() {
        window.addEventListener('resize', () => this.resize());
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        
        this.canvas.addEventListener('click', (e) => {
            if (this.clickTimer) clearTimeout(this.clickTimer);
            this.clickTimer = setTimeout(() => {
                this.handleClick(e);
            }, 250);
        });

        this.canvas.addEventListener('dblclick', (e) => {
            if (this.clickTimer) clearTimeout(this.clickTimer);
            this.handleDblClick(e);
        });

        this.canvas.addEventListener('wheel', (e) => this.handleWheel(e), { passive: false });
    }

    resize() {
        const rect = this.container.getBoundingClientRect();
        this.width = rect.width;
        this.height = rect.height;
        this.canvas.width = this.width * this.dpr;
        this.canvas.height = this.height * this.dpr;
        this.canvas.style.width = `${this.width}px`;
        this.canvas.style.height = `${this.height}px`;
        this.ctx.scale(this.dpr, this.dpr);
    }

    handleMouseMove(e) {
        const rect = this.canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left, my = e.clientY - rect.top;
        let found = -1;
        this.hoverTag = null;
        this.hoverScrollBtn = null;
        
        for (const btn of this.scrollButtonRects) {
            if (mx >= btn.x && mx <= btn.x + btn.w && my >= btn.y && my <= btn.y + btn.h) {
                this.hoverScrollBtn = btn;
                break;
            }
        }
        
        if (!this.hoverScrollBtn) {
            for (const tag of this.tagRects) {
                if (mx >= tag.x && mx <= tag.x + tag.w && my >= tag.y && my <= tag.y + tag.h) {
                    this.hoverTag = tag;
                    break;
                }
            }
        }

        this.hoverRowKey = null;
        if (this.dayRows && mx < this.sidebarWidth + 10) {
            for (const [key, row] of Object.entries(this.dayRows)) {
                if (my >= row.y && my <= row.y + row.h) {
                    this.hoverRowKey = key;
                    break;
                }
            }
        }

        for (let i = 0; i < 42; i++) {
            const r = this.getDayRect(i);
            if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) { found = i; break; }
        }
        this.app.animProps.hoverDay = found;
        document.body.style.cursor = (found !== -1 || this.hoverTag || this.hoverScrollBtn) ? 'pointer' : 'default';
    }

    handleWheel(e) {
        const rect = this.canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left, my = e.clientY - rect.top;
        const leftMargin = this.sidebarWidth + 10;
        
        if (mx < leftMargin) {
            e.preventDefault();

            let inRowScroll = false;
            
            const isHorizontalIntent = e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY);
            const scrollDelta = isHorizontalIntent ? (e.deltaX || e.deltaY) : 0;
            
            if (this.dayRows && scrollDelta !== 0) {
                for (const [dayKey, row] of Object.entries(this.dayRows)) {
                    if (my >= row.y && my <= row.y + row.h) {
                        if (row.maxScrollX < 0) {
                            this.dayTagScrolls[dayKey] = (this.dayTagScrolls[dayKey] || 0) + (scrollDelta > 0 ? -20 : 20);
                            
                            if (this.dayTagScrolls[dayKey] > 0) this.dayTagScrolls[dayKey] = 0;
                            if (this.dayTagScrolls[dayKey] < row.maxScrollX) this.dayTagScrolls[dayKey] = row.maxScrollX;
                            inRowScroll = true;
                        }
                        break;
                    }
                }
            }

            if (!inRowScroll && !isHorizontalIntent) {
                this.sidebarScrollY -= e.deltaY * 0.5;
                if (this.sidebarScrollY > 0) this.sidebarScrollY = 0;
                if (this.sidebarScrollY < this.maxSidebarScrollY) this.sidebarScrollY = this.maxSidebarScrollY;
            }
        }
    }

    handleClick(e) {
        if (this.hoverScrollBtn) {
            const dayKey = this.hoverScrollBtn.dayKey;
            const dir = this.hoverScrollBtn.dir;
            const scrollAmt = 80;
            const row = this.dayRows[dayKey];
            if (row) {
                this.dayTagScrolls[dayKey] = (this.dayTagScrolls[dayKey] || 0) + (dir === 'left' ? scrollAmt : -scrollAmt);
                if (this.dayTagScrolls[dayKey] > 0) this.dayTagScrolls[dayKey] = 0;
                if (this.dayTagScrolls[dayKey] < row.maxScrollX) this.dayTagScrolls[dayKey] = row.maxScrollX;
            }
            return;
        }

        if (this.hoverTag) return;
        if (this.app.animProps.hoverDay === -1) return;
        const { date } = this.getDayInfo(this.app.animProps.hoverDay);
        const dayEvents = this.app.events.filter(ev => ev.day === date.getDate() && ev.month === date.getMonth() && ev.year === date.getFullYear());
        this.app.ui.openDetailModal(date, dayEvents);
    }

    handleDblClick(e) {
        if (this.hoverTag) {
            const ev = this.app.events.find(ev => ev.id === this.hoverTag.event_id);
            if (ev) {
                this.app.selectedDayForEvent = new Date(ev.year, ev.month, ev.day);
                this.app.ui.openModal(ev);
            }
            return;
        }

        if (this.app.animProps.hoverDay === -1) return;
        const { date } = this.getDayInfo(this.app.animProps.hoverDay);
        this.app.selectedDayForEvent = new Date(date);
        
        this.app.ui.openModal();
    }

    drawProgressBar() {
        const now = new Date();
        const start = new Date(now.getFullYear(), 0, 0);
        const dayOfYear = Math.floor((now - start) / (1000 * 60 * 60 * 24));
        const totalDays = (now.getFullYear() % 4 === 0) ? 366 : 365;
        const percent = (dayOfYear / totalDays);

        const margin = 15, y = 15, h = 22, w = this.width * 0.89;

        this.ctx.fillStyle = this.app.theme === 'light' ? '#e2e8f0' : '#334155';
        this.ctx.beginPath(); this.ctx.roundRect(margin, y, w, h, 16); this.ctx.fill();

        this.ctx.fillStyle = this.app.theme === 'light' ? '#22c55e' : '#22c55e87';
        this.ctx.beginPath(); this.ctx.roundRect(margin, y, w * percent, h, 16); this.ctx.fill();

        this.ctx.font = 'bold 16px sans-serif';
        this.ctx.fillStyle = '#fff';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(`${Math.floor(percent * 100)}%`, margin + (w * percent) / 2, y + 16);

        this.ctx.textAlign = 'left';
        this.ctx.fillStyle = this.app.theme === 'light' ? '#0f172a' : '#f8fafc';
        this.ctx.fillText(`${dayOfYear}/${totalDays} dias`, margin + w + 15, y + 16);
    }

    drawLeftColumn() {
        const monthIdx = this.app.viewDate.getMonth();
        const year = this.app.viewDate.getFullYear();
        const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
        const topSpace = 65;
        const cellH = (this.height - topSpace - 20) / (daysInMonth + 2.5);

        this.ctx.fillStyle = '#fef08a';
        this.ctx.beginPath();
        this.ctx.roundRect(10, topSpace, this.sidebarWidth - 20, cellH * 2, 8);
        this.ctx.fill();

        this.ctx.fillStyle = '#000';
        this.ctx.textAlign = 'center';
        this.ctx.font = 'bold 16px sans-serif';
        this.ctx.fillText(`${MONTHS[monthIdx]} ${String(monthIdx + 1).padStart(2, '0')}/26`, this.sidebarWidth / 2, topSpace + cellH * 1.25);

        this.ctx.save();
        this.ctx.beginPath();
        this.ctx.rect(0, topSpace + cellH * 2, this.sidebarWidth, this.height - topSpace - cellH * 2);
        this.ctx.clip();

        let currentY = topSpace + (cellH * 2) + this.sidebarScrollY;
        this.tagRects = [];
        this.scrollButtonRects = [];
        
        if (!this.dayTagScrolls) this.dayTagScrolls = {};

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
            let currentX = clipX + (this.dayTagScrolls[dayKey] || 0);
            const noteY = y + Math.max(cellH * 0.65, itemHeight / 2 + 3);

            let maxScrollX = 0;

            dayNotes.forEach((note) => {
                this.ctx.textAlign = 'left';
                this.ctx.font = 'italic 10px sans-serif';
                
                const textWidth = this.ctx.measureText(note.tag_content).width;
                const tagPadding = 8;
                const tagWidth = textWidth + tagPadding * 2;
                
                if (this.hoverTag && this.hoverTag.id === note.id) {
                    this.ctx.fillStyle = '#22c55e';
                } else {
                    this.ctx.fillStyle = this.app.theme === 'light' ? '#e2e8f0' : '#334155';
                }
                
                const pillHeight = 16;
                const pillY = noteY - 11;
                this.ctx.beginPath();
                this.ctx.roundRect(currentX, pillY, tagWidth, pillHeight, 8);
                this.ctx.fill();

                if (this.hoverTag && this.hoverTag.id === note.id) {
                    this.ctx.fillStyle = '#ffffff';
                } else {
                    this.ctx.fillStyle = this.app.theme === 'light' ? '#475569' : '#cbd5e1';
                }
                this.ctx.fillText(note.tag_content, currentX + tagPadding, noteY);
                
                this.tagRects.push({
                    id: note.id,
                    event_id: note.event_id,
                    x: currentX,
                    y: pillY,
                    w: tagWidth,
                    h: pillHeight
                });
                
                currentX += tagWidth + 6;
            });
            
            const totalContentWidth = currentX - (clipX + (this.dayTagScrolls[dayKey] || 0));
            if (totalContentWidth > clipW) {
                maxScrollX = clipW - totalContentWidth;
                if (this.dayTagScrolls[dayKey] < maxScrollX) {
                    this.dayTagScrolls[dayKey] = maxScrollX;
                }
            } else {
                this.dayTagScrolls[dayKey] = 0;
            }
            
            if (!this.dayRows) this.dayRows = {};
            this.dayRows[dayKey] = { y: y, h: itemHeight, maxScrollX: maxScrollX };

            this.ctx.restore();
            
            if (maxScrollX < 0 && this.hoverRowKey === dayKey) {
                const currentS = this.dayTagScrolls[dayKey] || 0;
                const rowBg = isToday ? (this.app.theme === 'light' ? 'rgba(220, 252, 231, 0.95)' : 'rgba(20, 83, 45, 0.95)') : (this.app.theme === 'light' ? 'rgba(241, 245, 249, 0.95)' : 'rgba(30, 41, 59, 0.95)');
                
                if (currentS < 0) {
                    const lx = 35, lw = 20, lh = itemHeight - 2;
                    this.ctx.fillStyle = rowBg;
                    this.ctx.beginPath(); this.ctx.rect(lx, y + 1, lw, lh); this.ctx.fill();
                    
                    this.ctx.fillStyle = this.hoverScrollBtn && this.hoverScrollBtn.dayKey === dayKey && this.hoverScrollBtn.dir === 'left' ? '#22c55e' : (this.app.theme === 'light' ? '#0f172a' : '#fff');
                    this.ctx.font = 'bold 14px sans-serif';
                    this.ctx.textAlign = 'center';
                    this.ctx.fillText('<', lx + lw/2, y + itemHeight/2 + 4);
                    
                    this.scrollButtonRects.push({ dayKey, dir: 'left', x: lx, y: y+1, w: lw, h: lh });
                }
                
                if (currentS > maxScrollX) {
                    const rx = this.sidebarWidth - 30, rw = 20, rh = itemHeight - 2;
                    this.ctx.fillStyle = rowBg;
                    this.ctx.beginPath(); this.ctx.rect(rx, y + 1, rw, rh); this.ctx.fill();
                    
                    this.ctx.fillStyle = this.hoverScrollBtn && this.hoverScrollBtn.dayKey === dayKey && this.hoverScrollBtn.dir === 'right' ? '#22c55e' : (this.app.theme === 'light' ? '#0f172a' : '#fff');
                    this.ctx.font = 'bold 14px sans-serif';
                    this.ctx.textAlign = 'center';
                    this.ctx.fillText('>', rx + rw/2, y + itemHeight/2 + 4);
                    
                    this.scrollButtonRects.push({ dayKey, dir: 'right', x: rx, y: y+1, w: rw, h: rh });
                }
            }
            
            currentY += itemHeight;
        }
        
        this.ctx.restore();

        const maxContentHeight = currentY - this.sidebarScrollY - (topSpace + cellH * 2);
        const visibleHeight = this.height - topSpace - cellH * 2 - 20;
        this.maxSidebarScrollY = visibleHeight - maxContentHeight;
        if (this.maxSidebarScrollY > 0) this.maxSidebarScrollY = 0;
    }

    getDayRect(index) {
        const topSpace = 90;
        const leftMargin = this.sidebarWidth + 10;
        const cellW = (this.width - leftMargin - 20) / 7;
        const cellH = (this.height - topSpace - 20) / 6.2;
        const col = index % 7, row = Math.floor(index / 7);
        return { x: leftMargin + col * cellW + this.app.animProps.slideOffset, y: topSpace + row * cellH, w: cellW, h: cellH };
    }

    getDayInfo(index) {
        const firstDay = new Date(this.app.viewDate.getFullYear(), this.app.viewDate.getMonth(), 1).getDay();
        const date = new Date(this.app.viewDate.getFullYear(), this.app.viewDate.getMonth(), 1);
        date.setDate(1 - firstDay + index);
        return { date, isCurrentMonth: date.getMonth() === this.app.viewDate.getMonth(), isWeekend: date.getDay() === 0 || date.getDay() === 6 };
    }

    drawDay(index) {
        const r = this.getDayRect(index);
        const { date, isCurrentMonth, isWeekend } = this.getDayInfo(index);
        const isToday = date.toDateString() === this.app.currentDate.toDateString();

        this.ctx.save();

        if (!isCurrentMonth) {
            this.ctx.fillStyle = this.app.theme === 'light' ? '#f8fafc' : '#0f172a';
        } else if (isWeekend) {
            this.ctx.fillStyle = this.app.theme === 'light' ? 'rgba(254, 249, 195, 0.75)' : '#422006';
        } else {
            this.ctx.fillStyle = this.app.theme === 'light' ? '#ffffff' : '#1e293b';
        }

        this.ctx.beginPath();
        this.ctx.roundRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4, 10);
        this.ctx.fill();
        this.ctx.strokeStyle = this.app.theme === 'light' ? '#cbd5e1' : '#475569';
        this.ctx.stroke();

        if (isToday) {
            this.ctx.strokeStyle = '#22c55e';
            this.ctx.lineWidth = 3;
            this.ctx.stroke();
        }

        this.ctx.fillStyle = isCurrentMonth ? (this.app.theme === 'light' ? '#0f172a' : '#fff') : '#94a3b8';
        this.ctx.font = 'bold 11px sans-serif';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(date.getDate(), r.x + 10, r.y + 18);

        const dayEvents = this.app.events.filter(e => e.day === date.getDate() && e.month === date.getMonth() && e.year === date.getFullYear());
        let evY = r.y + 24;
        dayEvents.forEach(ev => {
            const colors = TAG_COLORS[ev.type] || { bg: '#eee', text: '#333' };
            this.ctx.fillStyle = colors.bg;
            this.ctx.beginPath(); this.ctx.roundRect(r.x + 6, evY, r.w - 12, 16, 4); this.ctx.fill();
            this.ctx.fillStyle = colors.text;
            this.ctx.font = 'bold 8px sans-serif';
            const timeStr = ev.start ? `${ev.start} ` : '';
            this.ctx.fillText(timeStr + ev.title, r.x + 10, evY + 11, r.w - 20);
            evY += 19;
        });

        this.ctx.restore();
    }

    render() {
        this.ctx.clearRect(0, 0, this.width, this.height);
        this.drawProgressBar();
        this.drawLeftColumn();

        const days = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];
        const leftMargin = this.sidebarWidth + 10;
        const cellW = (this.width - leftMargin - 20) / 7;
        this.ctx.font = 'bold 10px sans-serif';
        this.ctx.fillStyle = this.app.theme === 'light' ? '#334155' : '#94a3b8';
        this.ctx.textAlign = 'center';
        days.forEach((d, i) => {
            this.ctx.fillText(d, leftMargin + i * cellW + cellW / 2 + this.app.animProps.slideOffset, 80);
        });

        this.ctx.globalAlpha = this.app.animProps.opacity;
        for (let i = 0; i < 42; i++) this.drawDay(i);
        this.ctx.globalAlpha = 1;
    }
}
