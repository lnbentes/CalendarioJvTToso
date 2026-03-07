from .database import db
from datetime import datetime

class Event(db.Model):
    __tablename__ = "events"

    id = db.Column(db.String(36), primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    type = db.Column(db.String(200), nullable=False)
    start_time = db.Column(db.String(10), nullable=True) # "HH:mm"
    end_time = db.Column(db.String(10), nullable=True)
    day = db.Column(db.Integer, nullable=False)
    month = db.Column(db.Integer, nullable=False) # 0-11 to match JS
    year = db.Column(db.Integer, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "type": self.type,
            "start": self.start_time,
            "end": self.end_time,
            "day": self.day,
            "month": self.month,
            "year": self.year
        }

class DailyNote(db.Model):
    __tablename__ = "daily_tags_notes"
    
    id = db.Column(db.Integer, primary_key=True)
    event_id = db.Column(db.String(36), nullable=False)
    tag_content = db.Column(db.Text, nullable=False)
    day = db.Column(db.Integer, nullable=False)
    month = db.Column(db.Integer, nullable=False)
    year = db.Column(db.Integer, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "event_id": self.event_id,
            "tag_content": self.tag_content,
            "day": self.day,
            "month": self.month,
            "year": self.year
        }