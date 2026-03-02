from .database import db
from datetime import datetime

class Event(db.Model):
    __tablename__ = 'events'
    
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    tag = db.Column(db.String(50), nullable=False)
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
            "tag": self.tag,
            "start": self.start_time,
            "end": self.end_time,
            "day": self.day,
            "month": self.month,
            "year": self.year
        }

class DailyNote(db.Model):
    __tablename__ = 'daily_notes'
    
    id = db.Column(db.Integer, primary_key=True)
    content = db.Column(db.Text, nullable=False)
    day = db.Column(db.Integer, nullable=False)
    month = db.Column(db.Integer, nullable=False)
    year = db.Column(db.Integer, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "content": self.content,
            "day": self.day,
            "month": self.month,
            "year": self.year
        }
