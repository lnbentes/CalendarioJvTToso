import { CalendarAPI } from './api.js';
import { UIController } from './ui.js';
import { CalendarRenderer } from './renderer.js';

class CalendarApp {
    constructor() {
        this.theme = 'light';
        this.currentDate = new Date();
        this.viewDate = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth(), 1);
        this.animProps = { slideOffset: 0, opacity: 1, hoverDay: -1 };

        this.events = [];
        this.sidebarNotes = [];
        
        this.selectedDayForEvent = null;
        this.editingEventId = null;

        this.ui = new UIController(this);
        
        const canvas = document.getElementById('calendarCanvas');
        const ctx = canvas.getContext('2d');
        this.renderer = new CalendarRenderer(this, canvas, ctx);

        this.init();
    }

    async init() {
        await this.loadRemoteData();
        this.animate();
        this.ui.updateHeader();
    }

    async loadRemoteData() {
        try {
            this.events = await CalendarAPI.getEvents(this.viewDate.getMonth(), this.viewDate.getFullYear());
            this.sidebarNotes = await CalendarAPI.getTagsNotes();
        } catch (err) {
            console.error("Error loading data:", err);
        }
    }

    animate() {
        this.renderer.render();
        requestAnimationFrame(() => this.animate());
    }
}

// Global instance to allow access if needed
window.calendar = new CalendarApp();
