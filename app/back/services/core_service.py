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
    def get_notes():
        notes = DailyNote.query.all()
        return {f"{n.year}-{n.month}-{n.day}": n.tag_content for n in notes}

    @staticmethod
    def update_note(data):
        day, month, year = data.get('day'), data.get('month'), data.get('year')
        content = data.get('tag_content')
        event_id = data.get('event_id', '')
        
        note = DailyNote.query.filter_by(day=day, month=month, year=year).first()
        if note:
            if not content:
                db.session.delete(note)
            else:
                note.tag_content = content
                if event_id:
                    note.event_id = event_id
        elif content:
            note = DailyNote(tag_content=content, event_id=event_id, day=day, month=month, year=year)
            db.session.add(note)
        
        db.session.commit()
        return True
