from ..models import Event, DailyNote
from ..database import db
from flask import current_app

class CalendarService:
    @staticmethod
    def get_events(month=None, year=None):
        query = Event.query
        if month is not None:
            query = query.filter_by(month=month)
        if year is not None:
            query = query.filter_by(year=year)
        return [e.to_dict() for e in query.all()]

    @staticmethod
    def add_event(data):
        try:
            event = Event(
                id=data.get('id'),
                title=data.get('title'),
                type=data.get('type'),
                start_time=data.get('start'),
                end_time=data.get('end'),
                day=data.get('day'),
                month=data.get('month'),
                year=data.get('year')
            )
            db.session.add(event)
            db.session.commit()
            return event.to_dict()
        except Exception as e:
            db.session.rollback()
            current_app.logger.error(f"Error adding event: {str(e)}")
            raise e

    @staticmethod
    def delete_event(event_id):
        event = Event.query.get(event_id)
        if event:
            db.session.delete(event)
            db.session.commit()
            return True
        return False

    @staticmethod
    def update_event(event_id, data):
        try:
            event = Event.query.get(event_id)
            if not event:
                raise Exception("Event not found")
            event.title = data.get('title', event.title)
            event.type = data.get('type', event.type)
            event.start_time = data.get('start', event.start_time)
            event.end_time = data.get('end', event.end_time)
            event.day = data.get('day', event.day)
            event.month = data.get('month', event.month)
            event.year = data.get('year', event.year)
            db.session.commit()
            return event.to_dict()
        except Exception as e:
            db.session.rollback()
            current_app.logger.error(f"Error updating event: {str(e)}")
            raise e

    @staticmethod
    def get_notes():
        notes = DailyNote.query.all()
        return [n.to_dict() for n in notes]

    @staticmethod
    def update_note(data):
        day, month, year = data.get('day'), data.get('month'), data.get('year')
        tags = data.get('tags', []) # List of strings that start with #
        event_id = data.get('event_id', '')
        
        # Remove all old notes for this event
        if event_id:
            old_notes = DailyNote.query.filter_by(event_id=event_id).all()
            for note in old_notes:
                db.session.delete(note)
                
        # Insert new notes
        for tag in tags:
            note = DailyNote(tag_content=tag, event_id=event_id, day=day, month=month, year=year)
            db.session.add(note)
        
        db.session.commit()
        return True
