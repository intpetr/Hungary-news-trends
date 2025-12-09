import os
from flask import Flask, request, jsonify, session, send_from_directory
from flask_cors import CORS
from models import db, User, UserOpinion, Comment
from functools import wraps
from sqlalchemy import func

app = Flask(__name__)

app.config['SECRET_KEY'] = 'dev-secret-key-change-this'
app.config[
    'SQLALCHEMY_DATABASE_URI'] = ''
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

IMAGE_FOLDER = os.path.join(app.root_path, 'county_images')

app.config['SESSION_COOKIE_SAMESITE'] = 'Lax'
app.config['SESSION_COOKIE_SECURE'] = False
app.config['SESSION_COOKIE_HTTPONLY'] = True

CORS(app, supports_credentials=True, origins=["http://localhost:5173"])

db.init_app(app)

with app.app_context():
    db.create_all()


def login_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            return jsonify({"error": "Jogosulatlan hozzáférés"}), 401
        return f(*args, **kwargs)

    return decorated_function


# --- ADMIN DECORATOR ---
def admin_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            return jsonify({"error": "Jogosulatlan hozzáférés"}), 401

        user = User.query.get(session['user_id'])
        if not user or not user.admin:
            return jsonify({"error": "Admin jogosultság szükséges"}), 403

        return f(*args, **kwargs)

    return decorated_function


HUNGARY_DATA = {
    "Budapest": {"population": "1,752,000", "seat": "Budapest", "desc": "Magyarország fővárosa.",
                 "cities": ["Budapest"]},
    "Pest": {"population": "1,278,000", "seat": "Budapest", "desc": "A fővárost öleli körbe.",
             "cities": ["Érd", "Dunakeszi", "Gödöllő"]},
    "Baranya": {"population": "360,000", "seat": "Pécs", "desc": "Mediterrán hangulat.", "cities": ["Pécs", "Mohács"]},
    "Bács-Kiskun": {"population": "503,000", "seat": "Kecskemét", "desc": "A legnagyobb területű megye.",
                    "cities": ["Kecskemét", "Baja"]},
    "Békés": {"population": "330,000", "seat": "Békéscsaba", "desc": "Viharsarok.", "cities": ["Békéscsaba", "Gyula"]},
    "Borsod-Abaúj-Zemplén": {"population": "642,000", "seat": "Miskolc", "desc": "Bükk és Zemplén.",
                             "cities": ["Miskolc", "Ózd"]},
    "Csongrád": {"population": "400,000", "seat": "Szeged", "desc": "Napfény városa.",
                 "cities": ["Szeged", "Hódmezővásárhely"], "folder": "CsongradCsanad"},
    "Fejér": {"population": "417,000", "seat": "Székesfehérvár", "desc": "Királyok városa.",
              "cities": ["Székesfehérvár", "Dunaújváros"]},
    "Győr-Moson-Sopron": {"population": "467,000", "seat": "Győr", "desc": "Kisalföld.", "cities": ["Győr", "Sopron"]},
    "Hajdú-Bihar": {"population": "527,000", "seat": "Debrecen", "desc": "Hortobágy.",
                    "cities": ["Debrecen", "Hajdúszoboszló"]},
    "Heves": {"population": "294,000", "seat": "Eger", "desc": "Mátra és Bükk.", "cities": ["Eger", "Gyöngyös"]},
    "Jász-Nagykun-Szolnok": {"population": "370,000", "seat": "Szolnok", "desc": "Tisza.",
                             "cities": ["Szolnok", "Jászberény"]},
    "Komárom-Esztergom": {"population": "295,000", "seat": "Tatabánya", "desc": "Gerecse.",
                          "cities": ["Tatabánya", "Esztergom"]},
    "Nógrád": {"population": "190,000", "seat": "Salgótarján", "desc": "Palóc föld.",
               "cities": ["Salgótarján", "Balassagyarmat"]},
    "Somogy": {"population": "300,000", "seat": "Kaposvár", "desc": "Balaton déli part.",
               "cities": ["Kaposvár", "Siófok"]},
    "Szabolcs-Szatmár-Bereg": {"population": "552,000", "seat": "Nyíregyháza", "desc": "Szatmári síkság.",
                               "cities": ["Nyíregyháza", "Mátészalka"]},
    "Tolna": {"population": "217,000", "seat": "Szekszárd", "desc": "Dombvidék.", "cities": ["Szekszárd", "Paks"]},
    "Vas": {"population": "253,000", "seat": "Szombathely", "desc": "Alpokalja.", "cities": ["Szombathely", "Sárvár"]},
    "Veszprém": {"population": "341,000", "seat": "Veszprém", "desc": "Bakony.", "cities": ["Veszprém", "Pápa"]},
    "Zala": {"population": "268,000", "seat": "Zalaegerszeg", "desc": "Göcsej.",
             "cities": ["Zalaegerszeg", "Nagykanizsa"]}
}


@app.route('/api/county', methods=['GET'])
@login_required
def get_counties():
    return jsonify(HUNGARY_DATA)


@app.route('/api/dates', methods=['GET'])
@login_required
def get_dates():
    if not os.path.exists(IMAGE_FOLDER): return jsonify([])
    dates = [d for d in os.listdir(IMAGE_FOLDER) if os.path.isdir(os.path.join(IMAGE_FOLDER, d))]
    dates.sort()
    return jsonify(dates)


@app.route('/api/county/<date>/<county_name>/images', methods=['GET'])
@login_required
def get_county_images(date, county_name):
    target_folder = os.path.join(IMAGE_FOLDER, date, county_name)
    if not os.path.exists(target_folder): return jsonify([])
    files = [f for f in os.listdir(target_folder) if f.lower().endswith(('.png', '.jpg', '.jpeg', '.gif'))]
    return jsonify(files)


@app.route('/api/county/<date>/<county_name>/image/<filename>', methods=['GET'])
def serve_county_image(date, county_name, filename):
    target_folder = os.path.join(IMAGE_FOLDER, date, county_name)
    return send_from_directory(target_folder, filename)


@app.route('/api/votes/<date>', methods=['GET'])
@login_required
def get_votes(date):
    results = db.session.query(
        UserOpinion.county_name,
        func.sum(UserOpinion.up_votes).label('total_up'),
        func.sum(UserOpinion.down_votes).label('total_down')
    ).filter_by(date=date).group_by(UserOpinion.county_name).all()

    votes_map = {}
    for r in results:
        votes_map[r.county_name] = {
            'up': int(r.total_up or 0),
            'down': int(r.total_down or 0)
        }
    return jsonify(votes_map)


@app.route('/api/vote', methods=['POST'])
@login_required
def cast_vote():
    data = request.json
    date = data.get('date')
    county_name = data.get('county_name')
    vote_type = data.get('vote_type')
    user_id = session.get('user_id')

    if not all([date, county_name, vote_type]):
        return jsonify({"error": "Missing data"}), 400

    opinion = UserOpinion.query.filter_by(
        user_id=user_id,
        date=date,
        county_name=county_name
    ).first()

    if not opinion:
        opinion = UserOpinion(
            user_id=user_id,
            date=date,
            county_name=county_name,
            up_votes=1 if vote_type == 'up' else 0,
            down_votes=1 if vote_type == 'down' else 0
        )
        db.session.add(opinion)
    else:

        if vote_type == 'up':
            if opinion.up_votes == 1:
                opinion.up_votes = 0
            else:
                opinion.up_votes = 1
                opinion.down_votes = 0
        elif vote_type == 'down':
            if opinion.down_votes == 1:
                opinion.down_votes = 0
            else:
                opinion.up_votes = 0
                opinion.down_votes = 1

    db.session.commit()
    return jsonify({"message": "Vote recorded"}), 200


# --- ADMIN: RESET VOTES ---
@app.route('/api/vote/reset', methods=['POST'])
@admin_required
def reset_votes():
    data = request.json
    date = data.get('date')
    county_name = data.get('county_name')

    if not date or not county_name:
        return jsonify({"error": "Missing data"}), 400

    UserOpinion.query.filter_by(date=date, county_name=county_name).delete()
    db.session.commit()

    return jsonify({"message": "Votes reset successfully"}), 200


@app.route('/api/comments/<date>/<county_name>', methods=['GET'])
@login_required
def get_comments(date, county_name):
    comments = Comment.query.filter_by(date=date, county_name=county_name).order_by(Comment.created_at.desc()).all()
    return jsonify([c.to_dict(current_user_id=session.get('user_id')) for c in comments])


@app.route('/api/comments', methods=['POST'])
@login_required
def add_comment():
    data = request.json
    content = data.get('content')
    date = data.get('date')
    county_name = data.get('county_name')
    user_id = session.get('user_id')

    if not content or not date or not county_name:
        return jsonify({"error": "Missing fields"}), 400

    new_comment = Comment(
        content=content,
        date=date,
        county_name=county_name,
        user_id=user_id
    )
    db.session.add(new_comment)
    db.session.commit()
    return jsonify(new_comment.to_dict(user_id)), 201


@app.route('/api/comments/<int:comment_id>', methods=['PUT'])
@login_required
def update_comment(comment_id):
    comment = Comment.query.get_or_404(comment_id)
    if comment.user_id != session.get('user_id'):
        return jsonify({"error": "Unauthorized"}), 403

    data = request.json
    comment.content = data.get('content', comment.content)
    db.session.commit()
    return jsonify(comment.to_dict(session.get('user_id')))


@app.route('/api/comments/<int:comment_id>', methods=['DELETE'])
@login_required
def delete_comment(comment_id):
    comment = Comment.query.get_or_404(comment_id)
    user_id = session.get('user_id')
    user = User.query.get(user_id)

    # Allow if owner OR admin
    if comment.user_id != user_id and (not user or not user.admin):
        return jsonify({"error": "Unauthorized"}), 403

    db.session.delete(comment)
    db.session.commit()
    return jsonify({"message": "Deleted"})


@app.route('/register', methods=['POST'])
def register():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    if not username or not password: return jsonify({"error": "Hiányzó adatok"}), 400
    if User.query.filter_by(username=username).first(): return jsonify({"error": "Foglalt"}), 409
    new_user = User(username=username)
    new_user.set_password(password)
    db.session.add(new_user)
    db.session.commit()
    return jsonify({"message": "Siker"}), 201


@app.route('/login', methods=['POST'])
def login():
    data = request.json
    user = User.query.filter_by(username=data.get('username')).first()
    if user and user.check_password(data.get('password')):
        session['user_id'] = user.id
        return jsonify({"message": "Siker", "user": user.to_dict()}), 200
    return jsonify({"error": "Hiba"}), 401


@app.route('/logout', methods=['POST'])
@login_required
def logout():
    session.pop('user_id', None)
    return jsonify({"message": "Kijelentkezve"}), 200


@app.route('/me', methods=['GET'])
@login_required
def get_current_user():
    user = User.query.get(session.get('user_id'))
    if not user: session.pop('user_id', None); return jsonify({"error": "Hiba"}), 401
    return jsonify({"user": user.to_dict()})


@app.route('/api/user', methods=['PUT'])
@login_required
def update_user():
    user_id = session.get('user_id')
    user = User.query.get(user_id)
    if not user:
        return jsonify({"error": "Felhasználó nem található"}), 404

    data = request.json
    current_password = data.get('current_password')
    new_username = data.get('new_username')
    new_password = data.get('new_password')

    # Verify current password
    if not current_password:
        return jsonify({"error": "A jelenlegi jelszó megadása kötelező"}), 400

    if not user.check_password(current_password):
        return jsonify({"error": "Hibás jelenlegi jelszó"}), 401

    # Update Username
    if new_username and new_username != user.username:
        if User.query.filter_by(username=new_username).first():
            return jsonify({"error": "Ez a felhasználónév már foglalt"}), 409
        user.username = new_username

    # Update Password
    if new_password:
        if len(new_password) < 1:  # Basic check
            return jsonify({"error": "A jelszó túl rövid"}), 400
        user.set_password(new_password)

    db.session.commit()
    return jsonify({"message": "Sikeres frissítés", "user": user.to_dict()}), 200


if __name__ == '__main__':
    if not os.path.exists(IMAGE_FOLDER): os.makedirs(IMAGE_FOLDER)
    app.run(debug=True, port=8080)