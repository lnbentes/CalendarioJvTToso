import { CalendarAPI } from './api.js';

const TAG_COLORS = {
    'Tarefa': { bg: '#dcfce7', text: '#166534' },
    'Evento': { bg: '#e0f2fe', text: '#075985' },
    'Reunião': { bg: '#fef3c7', text: '#92400e' },
    'Aniversário': { bg: '#fae8ff', text: '#86198f' },
    'Compromisso': { bg: '#ffedd5', text: '#9a3412' },
    'Vistoria': { bg: '#f1f5f9', text: '#334155' },
    'Abono': { bg: '#d1fae5', text: '#065f46' },
    'Ponto Facultativo': { bg: '#ffe4e6', text: '#9f1239' },
    'Curso': { bg: '#e0e7ff', text: '#3730a3' }
};

const MONTHS = ["JANEIRO", "FEVEREIRO", "MARÇO", "ABRIL", "MAIO", "JUNHO", "JULHO", "AGOSTO", "SETEMBRO", "OUTUBRO", "NOVEMBRO", "DEZEMBRO"];

class CalendarApp {
    constructor() {
        this.canvas = document.getElementById('calendarCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.container = document.getElementById('canvas-container');

        this.theme = 'light';
        this.dpr = window.devicePixelRatio || 1;
        this.currentDate = new Date();
        this.viewDate = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth(), 1);

        this.sidebarWidth = 280;
        this.animProps = { slideOffset: 0, opacity: 1, hoverDay: -1 };

        this.events = [];
        this.sidebarNotes = [];

        this.selectedDayForEvent = null;
        
        this.sidebarScrollY = 0;
        this.maxSidebarScrollY = 0;
        this.clickTimer = null;
        this.hoverTag = null;
        this.tagRects = [];
        this.editingEventId = null;
        this.hoverRowKey = null;
        this.scrollButtonRects = [];
        this.hoverScrollBtn = null;

        this.init();
    }

    async init() {
        window.addEventListener('resize', () => this.resize());
        this.resize();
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

        // Buttons
        document.getElementById('prev-btn').addEventListener('click', () => this.prevMonth());
        document.getElementById('next-btn').addEventListener('click', () => this.nextMonth());
        document.getElementById('today-btn').addEventListener('click', () => this.goToToday());
        document.getElementById('theme-btn').addEventListener('click', () => this.toggleTheme());
        document.getElementById('save-event-btn').addEventListener('click', () => this.saveEvent());
        document.getElementById('close-modal-btn').addEventListener('click', () => this.closeModal());
        document.getElementById('close-detail-btn').addEventListener('click', () => this.closeDetailModal());
        document.getElementById('overlay').addEventListener('click', () => { this.closeModal(); this.closeDetailModal(); });

        await this.loadRemoteData();
        this.animate();
        this.updateHeader();
    }

    async loadRemoteData() {
        try {
            this.events = await CalendarAPI.getEvents(this.viewDate.getMonth(), this.viewDate.getFullYear());
            this.sidebarNotes = await CalendarAPI.getTagsNotes();
        } catch (err) {
            console.error("Error loading data:", err);
        }
    }

    toggleTheme() {
        this.theme = this.theme === 'light' ? 'dark' : 'light';
        document.body.setAttribute('data-theme', this.theme);
        const btn = document.getElementById('theme-btn');
        btn.innerHTML = this.theme === 'light' ?
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>' :
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="4.22" x2="19.78" y2="5.64"></line></svg>';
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

    updateHeader() {
        document.getElementById('month-display').innerText = `${MONTHS[this.viewDate.getMonth()]} ${this.viewDate.getFullYear()}`;
    }

    prevMonth() {
        gsap.to(this.animProps, {
            slideOffset: 60, opacity: 0, duration: 0.25, onComplete: async () => {
                this.viewDate.setMonth(this.viewDate.getMonth() - 1);
                this.updateHeader();
                await this.loadRemoteData();
                this.animProps.slideOffset = -60;
                gsap.to(this.animProps, { slideOffset: 0, opacity: 1, duration: 0.25 });
            }
        });
    }

    nextMonth() {
        gsap.to(this.animProps, {
            slideOffset: -60, opacity: 0, duration: 0.25, onComplete: async () => {
                this.viewDate.setMonth(this.viewDate.getMonth() + 1);
                this.updateHeader();
                await this.loadRemoteData();
                this.animProps.slideOffset = 60;
                gsap.to(this.animProps, { slideOffset: 0, opacity: 1, duration: 0.25 });
            }
        });
    }

    goToToday() {
        this.viewDate = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth(), 1);
        this.updateHeader();
        this.loadRemoteData();
    }

    drawProgressBar() {
        const now = new Date();
        const start = new Date(now.getFullYear(), 0, 0);
        const dayOfYear = Math.floor((now - start) / (1000 * 60 * 60 * 24));
        const totalDays = (now.getFullYear() % 4 === 0) ? 366 : 365;
        const percent = (dayOfYear / totalDays);

        const margin = 15, y = 15, h = 22, w = this.width * 0.89;

        this.ctx.fillStyle = this.theme === 'light' ? '#e2e8f0' : '#334155';
        this.ctx.beginPath(); this.ctx.roundRect(margin, y, w, h, 16); this.ctx.fill();

        this.ctx.fillStyle = this.theme === 'light' ? '#22c55e' : '#22c55e87';
        this.ctx.beginPath(); this.ctx.roundRect(margin, y, w * percent, h, 16); this.ctx.fill();

        this.ctx.font = 'bold 16px sans-serif';
        this.ctx.fillStyle = '#fff';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(`${Math.floor(percent * 100)}%`, margin + (w * percent) / 2, y + 16);

        this.ctx.textAlign = 'left';
        this.ctx.fillStyle = this.theme === 'light' ? '#0f172a' : '#f8fafc';
        this.ctx.fillText(`${dayOfYear}/${totalDays} dias`, margin + w + 15, y + 16);
    }

    drawLeftColumn() {
        const monthIdx = this.viewDate.getMonth();
        const year = this.viewDate.getFullYear();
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
        
        // Add scroll offsets per day if they don't exist
        if (!this.dayTagScrolls) this.dayTagScrolls = {};

        for (let i = 1; i <= daysInMonth; i++) {
            const isToday = (i === this.currentDate.getDate() && monthIdx === this.currentDate.getMonth() && year === this.currentDate.getFullYear());

            const dayNotes = this.sidebarNotes.filter(n => n.year === year && n.month === monthIdx && n.day === i);
            let itemHeight = cellH;
            
            // Note: Since tags are horizontal now, we keep the original cellH height unless it's too small, 
            // but we don't scale it dynamically by the number of tags.
            itemHeight = Math.max(cellH, 28); 

            const y = currentY;

            this.ctx.fillStyle = isToday ? (this.theme === 'light' ? '#dcfce7' : '#14532d') : (this.theme === 'light' ? '#f1f5f9' : '#1e293b');
            this.ctx.beginPath();
            this.ctx.roundRect(10, y + 1, this.sidebarWidth - 20, itemHeight - 2, 4);
            this.ctx.fill();

            this.ctx.strokeStyle = this.theme === 'light' ? '#cbd5e1' : '#334155';
            this.ctx.lineWidth = 1;
            this.ctx.stroke();

            this.ctx.fillStyle = this.theme === 'light' ? '#0f172a' : '#fff';
            this.ctx.font = 'bold 11px sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(i, 28, y + Math.max(cellH * 0.65, itemHeight / 2 + 3));

            // Set up clipping region for this specific day's tags row
            this.ctx.save();
            this.ctx.beginPath();
            // Start clipping area after the day number and leave a small right margin
            const clipX = 45;
            const clipW = this.sidebarWidth - clipX - 15;
            this.ctx.rect(clipX, y + 2, clipW, itemHeight - 4);
            this.ctx.clip();

            // Track X position for horizontal layout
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
                
                // Draw pill background
                if (this.hoverTag && this.hoverTag.id === note.id) {
                    this.ctx.fillStyle = '#22c55e'; // hover color
                } else {
                    this.ctx.fillStyle = this.theme === 'light' ? '#e2e8f0' : '#334155'; // standard pill color
                }
                
                const pillHeight = 16;
                const pillY = noteY - 11;
                this.ctx.beginPath();
                this.ctx.roundRect(currentX, pillY, tagWidth, pillHeight, 8);
                this.ctx.fill();

                // Draw text
                if (this.hoverTag && this.hoverTag.id === note.id) {
                    this.ctx.fillStyle = '#ffffff';
                } else {
                    this.ctx.fillStyle = this.theme === 'light' ? '#475569' : '#cbd5e1';
                }
                this.ctx.fillText(note.tag_content, currentX + tagPadding, noteY);
                
                // Save rect for hit detection 
                this.tagRects.push({
                    id: note.id,
                    event_id: note.event_id,
                    x: currentX,
                    y: pillY,
                    w: tagWidth,
                    h: pillHeight
                });
                
                currentX += tagWidth + 6; // advance X + gap
            });
            
            // Calculate max horizontal scroll for this row
            const totalContentWidth = currentX - (clipX + (this.dayTagScrolls[dayKey] || 0));
            if (totalContentWidth > clipW) {
                maxScrollX = clipW - totalContentWidth;
                
                // Keep scroll bounded
                if (this.dayTagScrolls[dayKey] < maxScrollX) {
                    this.dayTagScrolls[dayKey] = maxScrollX;
                }
            } else {
                this.dayTagScrolls[dayKey] = 0;
            }
            
            // Store bounds for detecting scroll events on this row
            if (!this.dayRows) this.dayRows = {};
            this.dayRows[dayKey] = {
                y: y,
                h: itemHeight,
                maxScrollX: maxScrollX
            };

            this.ctx.restore();
            
            // Draw scroll arrows if scrollable and hovered
            if (maxScrollX < 0 && this.hoverRowKey === dayKey) {
                const currentS = this.dayTagScrolls[dayKey] || 0;
                const rowBg = isToday ? (this.theme === 'light' ? 'rgba(220, 252, 231, 0.95)' : 'rgba(20, 83, 45, 0.95)') : (this.theme === 'light' ? 'rgba(241, 245, 249, 0.95)' : 'rgba(30, 41, 59, 0.95)');
                
                if (currentS < 0) {
                    const lx = 35, lw = 20, lh = itemHeight - 2;
                    this.ctx.fillStyle = rowBg;
                    this.ctx.beginPath(); this.ctx.rect(lx, y + 1, lw, lh); this.ctx.fill();
                    
                    this.ctx.fillStyle = this.hoverScrollBtn && this.hoverScrollBtn.dayKey === dayKey && this.hoverScrollBtn.dir === 'left' ? '#22c55e' : (this.theme === 'light' ? '#0f172a' : '#fff');
                    this.ctx.font = 'bold 14px sans-serif';
                    this.ctx.textAlign = 'center';
                    this.ctx.fillText('<', lx + lw/2, y + itemHeight/2 + 4);
                    
                    this.scrollButtonRects.push({ dayKey, dir: 'left', x: lx, y: y+1, w: lw, h: lh });
                }
                
                if (currentS > maxScrollX) {
                    const rx = this.sidebarWidth - 30, rw = 20, rh = itemHeight - 2;
                    this.ctx.fillStyle = rowBg;
                    this.ctx.beginPath(); this.ctx.rect(rx, y + 1, rw, rh); this.ctx.fill();
                    
                    this.ctx.fillStyle = this.hoverScrollBtn && this.hoverScrollBtn.dayKey === dayKey && this.hoverScrollBtn.dir === 'right' ? '#22c55e' : (this.theme === 'light' ? '#0f172a' : '#fff');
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
        return { x: leftMargin + col * cellW + this.animProps.slideOffset, y: topSpace + row * cellH, w: cellW, h: cellH };
    }

    getDayInfo(index) {
        const firstDay = new Date(this.viewDate.getFullYear(), this.viewDate.getMonth(), 1).getDay();
        const date = new Date(this.viewDate.getFullYear(), this.viewDate.getMonth(), 1);
        date.setDate(1 - firstDay + index);
        return { date, isCurrentMonth: date.getMonth() === this.viewDate.getMonth(), isWeekend: date.getDay() === 0 || date.getDay() === 6 };
    }

    drawDay(index) {
        const r = this.getDayRect(index);
        const { date, isCurrentMonth, isWeekend } = this.getDayInfo(index);
        const isToday = date.toDateString() === this.currentDate.toDateString();

        this.ctx.save();

        if (!isCurrentMonth) {
            this.ctx.fillStyle = this.theme === 'light' ? '#f8fafc' : '#0f172a';
        } else if (isWeekend) {
            this.ctx.fillStyle = this.theme === 'light' ? 'rgba(254, 249, 195, 0.75)' : '#422006';
        } else {
            this.ctx.fillStyle = this.theme === 'light' ? '#ffffff' : '#1e293b';
        }

        this.ctx.beginPath();
        this.ctx.roundRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4, 10);
        this.ctx.fill();
        this.ctx.strokeStyle = this.theme === 'light' ? '#cbd5e1' : '#475569';
        this.ctx.stroke();

        if (isToday) {
            this.ctx.strokeStyle = '#22c55e';
            this.ctx.lineWidth = 3;
            this.ctx.stroke();
        }

        this.ctx.fillStyle = isCurrentMonth ? (this.theme === 'light' ? '#0f172a' : '#fff') : '#94a3b8';
        this.ctx.font = 'bold 11px sans-serif';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(date.getDate(), r.x + 10, r.y + 18);

        const dayEvents = this.events.filter(e => e.day === date.getDate() && e.month === date.getMonth() && e.year === date.getFullYear());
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
        this.animProps.hoverDay = found;
        document.body.style.cursor = (found !== -1 || this.hoverTag || this.hoverScrollBtn) ? 'pointer' : 'default';
    }

    handleWheel(e) {
        const rect = this.canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left, my = e.clientY - rect.top;
        const leftMargin = this.sidebarWidth + 10;
        
        if (mx < leftMargin) {
            e.preventDefault();

            // Check if hovering over a specific day row to do horizontal scrolling instead
            let inRowScroll = false;
            
            // First check if shift key is pressed (common for horizontal scroll intent)
            const isHorizontalIntent = e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY);
            // Use deltaX if present, otherwise fallback to deltaY mapped to X axis
            const scrollDelta = isHorizontalIntent ? (e.deltaX || e.deltaY) : 0;
            
            if (this.dayRows && scrollDelta !== 0) {
                // Determine which row we are hovering over
                for (const [dayKey, row] of Object.entries(this.dayRows)) {
                    if (my >= row.y && my <= row.y + row.h) {
                        if (row.maxScrollX < 0) {
                            // Row is scrollable horizontally
                            this.dayTagScrolls[dayKey] = (this.dayTagScrolls[dayKey] || 0) + (scrollDelta > 0 ? -20 : 20);
                            
                            // Clamp values
                            if (this.dayTagScrolls[dayKey] > 0) this.dayTagScrolls[dayKey] = 0;
                            if (this.dayTagScrolls[dayKey] < row.maxScrollX) this.dayTagScrolls[dayKey] = row.maxScrollX;
                            inRowScroll = true;
                        }
                        break;
                    }
                }
            }

            if (!inRowScroll && !isHorizontalIntent) {
                // Regular vertical scrolling of the entire sidebar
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
        if (this.animProps.hoverDay === -1) return;
        const { date } = this.getDayInfo(this.animProps.hoverDay);
        this.openDetailModal(date);
    }

    handleDblClick(e) {
        if (this.hoverTag) {
            const ev = this.events.find(ev => ev.id === this.hoverTag.event_id);
            if (ev) {
                this.selectedDayForEvent = new Date(ev.year, ev.month, ev.day);
                this.openModal(ev);
            }
            return;
        }

        if (this.animProps.hoverDay === -1) return;
        const { date } = this.getDayInfo(this.animProps.hoverDay);
        this.selectedDayForEvent = new Date(date);
        
        this.openModal();
    }

    openModal(eventToEdit = null) {
        document.getElementById('overlay').style.display = 'block';
        const m = document.getElementById('event-modal');
        m.style.display = 'block';
        gsap.fromTo(m, { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(1.7)" });

        if (eventToEdit) {
            this.editingEventId = eventToEdit.id;
            document.getElementById('event-title').value = eventToEdit.title || '';
            document.getElementById('event-type').value = eventToEdit.type || 'Evento';
            document.getElementById('event-start').value = eventToEdit.start || '';
            document.getElementById('event-end').value = eventToEdit.end || '';
            
            // Reconstruct tags string
            const eventNotes = this.sidebarNotes.filter(n => n.event_id === eventToEdit.id);
            const tagsStr = eventNotes.map(n => n.tag_content).join(' ');
            document.getElementById('event-tag-note').value = tagsStr;
        } else {
            this.editingEventId = null;
            document.getElementById('event-title').value = '';
            document.getElementById('event-type').value = 'Evento';
            document.getElementById('event-start').value = '';
            document.getElementById('event-end').value = '';
            document.getElementById('event-tag-note').value = '';
        }
    }

    closeModal() {
        const m = document.getElementById('event-modal');
        gsap.to(m, {
            opacity: 0, scale: 0.8, duration: 0.2, onComplete: () => {
                m.style.display = 'none';
            }
        });
        document.getElementById('overlay').style.display = 'none';
    }

    openDetailModal(date) {
        document.getElementById('overlay').style.display = 'block';
        const d = document.getElementById('day-detail-modal');
        d.style.display = 'block';
        document.getElementById('day-detail-title').innerText = `Eventos do dia ${date.getDate()}/${date.getMonth() + 1}`;
        
        const dayEvents = this.events.filter(e => e.day === date.getDate() && e.month === date.getMonth() && e.year === date.getFullYear());
        const listDiv = document.getElementById('day-detail-list');
        listDiv.innerHTML = '';
        
        if (dayEvents.length === 0) {
            listDiv.innerHTML = '<p style="font-size: 13px; opacity: 0.6; text-align: center;">Nenhum evento neste dia.</p>';
        } else {
            dayEvents.forEach(ev => {
                const el = document.createElement('div');
                const colors = TAG_COLORS[ev.type] || { bg: '#eee', text: '#333' };
                el.style.background = colors.bg;
                el.style.color = colors.text;
                el.style.padding = '10px';
                el.style.borderRadius = '8px';
                el.style.fontSize = '12px';
                el.style.cursor = 'pointer';
                el.style.fontWeight = 'bold';
                
                const timeStr = ev.start ? `${ev.start} ` : '';
                el.innerText = `${timeStr}${ev.title}`;
                
                el.addEventListener('click', () => {
                    this.closeDetailModal();
                    this.selectedDayForEvent = new Date(ev.year, ev.month, ev.day);
                    this.openModal(ev);
                });
                
                listDiv.appendChild(el);
            });
        }
        
        gsap.fromTo(d, { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(1.7)" });
    }

    closeDetailModal() {
        const d = document.getElementById('day-detail-modal');
        gsap.to(d, {
            opacity: 0, scale: 0.8, duration: 0.2, onComplete: () => {
                d.style.display = 'none';
            }
        });
        if (document.getElementById('event-modal').style.display !== 'block') {
            document.getElementById('overlay').style.display = 'none';
        }
    }

    makeid() {
        return self.crypto.randomUUID ? self.crypto.randomUUID() : ([1e7]+-1e3+-4e3+-8e3+-1e11).replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
    }

    async saveEvent() {
        const title = document.getElementById('event-title').value;
        const type = document.getElementById('event-type').value;
        const start = document.getElementById('event-start').value;
        const end = document.getElementById('event-end').value;
        const tagsNoteText = document.getElementById('event-tag-note').value;
        
        const tagMatches = tagsNoteText.match(/#[\wÀ-ú]+/g) || [];

        if (title && this.selectedDayForEvent) {
            const eventData = {
                id: this.editingEventId ? this.editingEventId : this.makeid(),
                title: title,
                type: type,
                start: start,
                end: end,
                day: this.selectedDayForEvent.getDate(),
                month: this.selectedDayForEvent.getMonth(),
                year: this.selectedDayForEvent.getFullYear()
            };
            
            if (this.editingEventId) {
                await CalendarAPI.updateEvent(this.editingEventId, eventData);
            } else {
                await CalendarAPI.addEvent(eventData);
            }

            const tagsNoteData = {
                tags: tagMatches,
                event_id: eventData.id,
                day: this.selectedDayForEvent.getDate(),
                month: this.selectedDayForEvent.getMonth(),
                year: this.selectedDayForEvent.getFullYear()
            };
            await CalendarAPI.updateNote(tagsNoteData);
        }

        // Refresh Data
        await this.loadRemoteData();
        this.closeModal();
    }

    animate() {
        this.ctx.clearRect(0, 0, this.width, this.height);
        this.drawProgressBar();
        this.drawLeftColumn();

        const days = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];
        const leftMargin = this.sidebarWidth + 10;
        const cellW = (this.width - leftMargin - 20) / 7;
        this.ctx.font = 'bold 10px sans-serif';
        this.ctx.fillStyle = this.theme === 'light' ? '#334155' : '#94a3b8';
        this.ctx.textAlign = 'center';
        days.forEach((d, i) => {
            this.ctx.fillText(d, leftMargin + i * cellW + cellW / 2 + this.animProps.slideOffset, 80);
        });

        this.ctx.globalAlpha = this.animProps.opacity;
        for (let i = 0; i < 42; i++) this.drawDay(i);
        this.ctx.globalAlpha = 1;

        requestAnimationFrame(() => this.animate());
    }
}

// Global instance to allow access if needed (though we use event listeners now)
window.calendar = new CalendarApp();
