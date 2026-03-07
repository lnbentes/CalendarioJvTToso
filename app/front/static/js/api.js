export const CalendarAPI = {
    async getEvents(month, year) {
        const resp = await fetch(`/api/events?month=${month}&year=${year}`);
        return await resp.json();
    },

    async addEvent(eventData) {
        const resp = await fetch('/api/events', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(eventData)
        });
        return await resp.json();
    },

    async updateEvent(eventId, eventData) {
        const resp = await fetch(`/api/events/${eventId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(eventData)
        });
        return await resp.json();
    },

    async deleteEvent(eventId) {
        const resp = await fetch(`/api/events/${eventId}`, {
            method: 'DELETE'
        });
        return await resp.json();
    },

    async getTagsNotes() {
        const resp = await fetch('/api/notes');
        return await resp.json();
    },

    async updateNote(noteData) {
        const resp = await fetch('/api/notes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(noteData)
        });
        return await resp.json();
    }
};
