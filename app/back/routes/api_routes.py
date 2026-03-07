from flask import Blueprint, request, jsonify
from ..services.core_service import CalendarService

api_bp = Blueprint('api', __name__, url_prefix='/api')

@api_bp.route('/events', methods=['GET'])
def get_events():
    month = request.args.get('month', type=int)
    year = request.args.get('year', type=int)
    events = CalendarService.get_events(month, year)
    return jsonify(events)

@api_bp.route('/events', methods=['POST'])
def add_event():
    data = request.json
    try:
        event = CalendarService.add_event(data)
        return jsonify(event), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@api_bp.route('/events/<string:event_id>', methods=['DELETE'])
def delete_event(event_id):
    if CalendarService.delete_event(event_id):
        return jsonify({"success": True})
    return jsonify({"error": "Event not found"}), 404

@api_bp.route('/events/<string:event_id>', methods=['PUT'])
def update_event(event_id):
    data = request.json
    try:
        event = CalendarService.update_event(event_id, data)
        return jsonify(event), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@api_bp.route('/notes', methods=['GET'])
def get_notes():
    notes = CalendarService.get_notes()
    return jsonify(notes)

@api_bp.route('/notes', methods=['POST'])
def update_note():
    data = request.json
    CalendarService.update_note(data)
    return jsonify({"success": True})
