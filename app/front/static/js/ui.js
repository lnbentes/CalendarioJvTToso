import { MONTHS, TAG_COLORS } from './constants.js';
import { CalendarAPI } from './api.js';
import { makeid } from './utils.js';

export class UIController {
    constructor(app) {
        this.app = app;
        
        // Modal references
        this.eventModal = document.getElementById('event-modal');
        this.detailModal = document.getElementById('day-detail-modal');
        this.overlay = document.getElementById('overlay');
        
        // Form references
        this.eventTitle = document.getElementById('event-title');
        this.eventType = document.getElementById('event-type');
        this.eventStart = document.getElementById('event-start');
        this.eventEnd = document.getElementById('event-end');
        this.eventTagNote = document.getElementById('event-tag-note');
        this.monthDisplay = document.getElementById('month-display');

        this.setupEventListeners();
    }

    setupEventListeners() {
        document.getElementById('prev-btn').addEventListener('click', () => this.prevMonth());
        document.getElementById('next-btn').addEventListener('click', () => this.nextMonth());
        document.getElementById('today-btn').addEventListener('click', () => this.goToToday());
        document.getElementById('theme-btn').addEventListener('click', () => this.toggleTheme());
        document.getElementById('save-event-btn').addEventListener('click', () => this.saveEvent());
        document.getElementById('close-modal-btn').addEventListener('click', () => this.closeModal());
        document.getElementById('close-detail-btn').addEventListener('click', () => this.closeDetailModal());
        this.overlay.addEventListener('click', () => { 
            this.closeModal(); 
            this.closeDetailModal(); 
        });
    }

    updateHeader() {
        this.monthDisplay.innerText = `${MONTHS[this.app.viewDate.getMonth()]} ${this.app.viewDate.getFullYear()}`;
    }

    toggleTheme() {
        this.app.theme = this.app.theme === 'light' ? 'dark' : 'light';
        document.body.setAttribute('data-theme', this.app.theme);
        this.updateThemeBtn(this.app.theme);
    }

    updateThemeBtn(theme) {
        const btn = document.getElementById('theme-btn');
        btn.innerHTML = theme === 'light' ?
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>' :
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="4.22" x2="19.78" y2="5.64"></line></svg>';
    }

    prevMonth() {
        gsap.to(this.app.animProps, {
            slideOffset: 60, opacity: 0, duration: 0.25, onComplete: async () => {
                this.app.viewDate.setMonth(this.app.viewDate.getMonth() - 1);
                this.updateHeader();
                await this.app.loadRemoteData();
                this.app.animProps.slideOffset = -60;
                gsap.to(this.app.animProps, { slideOffset: 0, opacity: 1, duration: 0.25 });
            }
        });
    }

    nextMonth() {
        gsap.to(this.app.animProps, {
            slideOffset: -60, opacity: 0, duration: 0.25, onComplete: async () => {
                this.app.viewDate.setMonth(this.app.viewDate.getMonth() + 1);
                this.updateHeader();
                await this.app.loadRemoteData();
                this.app.animProps.slideOffset = 60;
                gsap.to(this.app.animProps, { slideOffset: 0, opacity: 1, duration: 0.25 });
            }
        });
    }

    goToToday() {
        this.app.viewDate = new Date(this.app.currentDate.getFullYear(), this.app.currentDate.getMonth(), 1);
        this.updateHeader();
        this.app.loadRemoteData();
    }

    openModal(eventToEdit = null) {
        this.overlay.style.display = 'block';
        this.eventModal.style.display = 'block';
        gsap.fromTo(this.eventModal, { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(1.7)" });

        if (eventToEdit) {
            this.app.editingEventId = eventToEdit.id;
            this.eventTitle.value = eventToEdit.title || '';
            this.eventType.value = eventToEdit.type || 'Evento';
            this.eventStart.value = eventToEdit.start || '';
            this.eventEnd.value = eventToEdit.end || '';
            
            // Reconstruct tags string
            const eventNotes = this.app.sidebarNotes.filter(n => n.event_id === eventToEdit.id);
            const tagsStr = eventNotes.map(n => n.tag_content).join(' ');
            this.eventTagNote.value = tagsStr;
        } else {
            this.app.editingEventId = null;
            this.eventTitle.value = '';
            this.eventType.value = 'Evento';
            this.eventStart.value = '';
            this.eventEnd.value = '';
            this.eventTagNote.value = '';
        }
    }

    closeModal() {
        gsap.to(this.eventModal, {
            opacity: 0, scale: 0.8, duration: 0.2, onComplete: () => {
                this.eventModal.style.display = 'none';
            }
        });
        if (this.detailModal.style.display !== 'block') {
            this.overlay.style.display = 'none';
        }
    }

    openDetailModal(date, dayEvents) {
        this.overlay.style.display = 'block';
        this.detailModal.style.display = 'block';
        document.getElementById('day-detail-title').innerText = `Eventos do dia ${date.getDate()}/${date.getMonth() + 1}`;
        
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
                    this.app.selectedDayForEvent = new Date(ev.year, ev.month, ev.day);
                    this.openModal(ev);
                });
                
                listDiv.appendChild(el);
            });
        }
        
        gsap.fromTo(this.detailModal, { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(1.7)" });
    }

    closeDetailModal() {
        gsap.to(this.detailModal, {
            opacity: 0, scale: 0.8, duration: 0.2, onComplete: () => {
                this.detailModal.style.display = 'none';
            }
        });
        if (this.eventModal.style.display !== 'block') {
            this.overlay.style.display = 'none';
        }
    }

    getFormData() {
        return {
            title: this.eventTitle.value,
            type: this.eventType.value,
            start: this.eventStart.value,
            end: this.eventEnd.value,
            tagsNoteText: this.eventTagNote.value
        };
    }

    async saveEvent() {
        const formData = this.getFormData();
        const tagMatches = formData.tagsNoteText.match(/#[\wÀ-ú]+/g) || [];

        if (formData.title && this.app.selectedDayForEvent) {
            const eventData = {
                id: this.app.editingEventId ? this.app.editingEventId : makeid(),
                title: formData.title,
                type: formData.type,
                start: formData.start,
                end: formData.end,
                day: this.app.selectedDayForEvent.getDate(),
                month: this.app.selectedDayForEvent.getMonth(),
                year: this.app.selectedDayForEvent.getFullYear()
            };
            
            if (this.app.editingEventId) {
                await CalendarAPI.updateEvent(this.app.editingEventId, eventData);
            } else {
                await CalendarAPI.addEvent(eventData);
            }

            const tagsNoteData = {
                tags: tagMatches,
                event_id: eventData.id,
                day: this.app.selectedDayForEvent.getDate(),
                month: this.app.selectedDayForEvent.getMonth(),
                year: this.app.selectedDayForEvent.getFullYear()
            };
            await CalendarAPI.updateNote(tagsNoteData);
        }

        await this.app.loadRemoteData();
        this.closeModal();
    }
}
