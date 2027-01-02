from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()


class Profile(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False, default="Vikrant")
    title = db.Column(db.String(160), nullable=False, default="CSE Undergrad & Developer")
    bio = db.Column(db.Text, nullable=False, default="")


class Project(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(160), nullable=False)
    description = db.Column(db.Text, nullable=False, default="")
    link = db.Column(db.String(300), nullable=False, default="#")

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "description": self.description,
            "link": self.link,
        }


class Skill(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    icon_key = db.Column(db.String(40), nullable=False, default="c")

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "icon_key": self.icon_key,
        }


class Achievement(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    text = db.Column(db.Text, nullable=False)


class Certificate(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(180), nullable=False)
    issuer = db.Column(db.String(160), nullable=False, default="")
    credential_url = db.Column(db.String(300), nullable=False, default="")

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "issuer": self.issuer,
            "url": self.credential_url,
        }