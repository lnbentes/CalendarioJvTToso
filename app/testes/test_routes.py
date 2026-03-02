import pytest
from app.back import create_app, db
from app.back.models import Event

@pytest.fixture
def app():
    app = create_app()
    app.config.update({
        "TESTING": True,
        "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:"
    })

    with app.app_context():
        db.create_all()
        yield app
        db.drop_all()

@pytest.fixture
def client(app):
    return app.test_client()

def test_add_event(client):
    response = client.post('/api/events', json={
        "title": "Test Event",
        "tag": "Tarefa",
        "day": 10,
        "month": 3,
        "year": 2024
    })
    assert response.status_code == 201
    assert response.json['title'] == "Test Event"

def test_get_events(client):
    client.post('/api/events', json={
        "title": "Event 1",
        "tag": "Tarefa",
        "day": 10,
        "month": 3,
        "year": 2024
    })
    response = client.get('/api/events?month=3&year=2024')
    assert response.status_code == 200
    assert len(response.json) == 1
