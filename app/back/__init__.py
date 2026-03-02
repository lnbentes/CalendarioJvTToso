from flask import Flask
from .database import db
from .utils.logger import setup_logger
import os

def create_app():
    app = Flask(__name__, 
                template_folder='../front/templates', 
                static_folder='../front/static')
    
    # Configuration
    basedir = os.path.abspath(os.path.dirname(__file__))
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///' + os.path.join(basedir, '../../instance/calendar.db')
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['SECRET_KEY'] = 'dev-key-calendar'

    # Initialize extensions
    db.init_app(app)
    setup_logger(app)

    # Ensure the instance folder exists
    try:
        os.makedirs(os.path.join(basedir, '../../instance'))
    except OSError:
        pass

    # Register Blueprints
    from .routes.api_routes import api_bp
    app.register_blueprint(api_bp)

    # Routes for frontend
    @app.route('/')
    def index():
        from flask import render_template
        return render_template('index.html')

    @app.after_request
    def add_header(response):
        # Ensure PWA assets aren't cached too aggressively during development
        response.headers['Cache-Control'] = 'no-store, no-cache, must-revalidate, post-check=0, pre-check=0, max-age=0'
        return response

    with app.app_context():
        db.create_all()

    return app
