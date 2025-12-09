from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.sql import func

db = SQLAlchemy()


class User(db.Model):
    __tablename__ = 'users'

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password = db.Column(db.String(200), nullable=False)
    # Admin column
    admin = db.Column(db.Boolean, default=False)

    def set_password(self, password):
        self.password = password

    def check_password(self, password):
        return self.password == password

    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'admin': self.admin
        }


class UserOpinion(db.Model):
    __tablename__ = 'user_opinions'

    id = db.Column(db.Integer, primary_key=True)
    # Storing date as String (YYYY-MM-DD) for exact matching with folder names
    date = db.Column(db.String(20), nullable=False)
    county_name = db.Column(db.String(100), nullable=False)
    up_votes = db.Column(db.Integer, default=0)
    down_votes = db.Column(db.Integer, default=0)

    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    user = db.relationship('User', backref=db.backref('opinions', lazy=True))

    def to_dict(self):
        return {
            'id': self.id,
            'date': self.date,
            'county_name': self.county_name,
            'up_votes': self.up_votes,
            'down_votes': self.down_votes,
            'user_id': self.user_id
        }


class Comment(db.Model):
    __tablename__ = 'comments'

    id = db.Column(db.Integer, primary_key=True)
    content = db.Column(db.Text, nullable=False)
    date = db.Column(db.String(20), nullable=False)
    county_name = db.Column(db.String(100), nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), server_default=func.now())
    updated_at = db.Column(db.DateTime(timezone=True), onupdate=func.now())

    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    user = db.relationship('User', backref=db.backref('comments', lazy=True))

    def to_dict(self, current_user_id=None):
        return {
            'id': self.id,
            'content': self.content,
            'date': self.date,
            'county_name': self.county_name,
            'username': self.user.username,
            'user_id': self.user_id,
            'created_at': self.created_at,
            'is_owner': self.user_id == current_user_id
        }