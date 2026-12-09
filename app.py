import os
import re
import time
from collections import defaultdict, deque
from threading import Lock

import requests
from flask import Flask, jsonify, render_template, request
from werkzeug.middleware.proxy_fix import ProxyFix

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024

# Render gibi proxy arkasındaki ortamlarda gerçek istemci IP'sini almak için.
# Yalnızca güvenilir hosting proxy'si arkasında kullanın.
if os.getenv("TRUST_PROXY", "0") == "1":
    app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1)

API_URL = "https://api.hazaclub.com/user/share_page"
API_REFERER = "https://h5.hazaclub.com/"
HTTP_TIMEOUT = 15

# Basit bellek içi hız sınırı. Çoklu sunucu/instance için Redis tabanlı limit gerekir.
RATE_LIMIT = int(os.getenv("RATE_LIMIT_PER_MINUTE", "15"))
_hits = defaultdict(deque)
_hits_lock = Lock()

ALLOWED_FIELDS = {
    "nick", "mid", "desc", "basic_intros", "mbti_info", "mbti",
    "country_code", "region", "lang", "tz", "follows", "fans",
    "new_fans", "friend_num", "visit_num", "new_visited_num",
    "room_online_time", "favor_liveroom_num", "show_liveroom",
    "online_status", "avatar", "profile_background"
}

def limited(client_ip):
    now = time.time()
    with _hits_lock:
        q = _hits[client_ip]
        while q and now - q[0] > 60:
            q.popleft()
        if len(q) >= RATE_LIMIT:
            return True
        q.append(now)
        return False

def safe_profile(source):
    # API'nin döndürdüğü beklenmeyen alanları dışarı aktarma.
    return {k: v for k, v in source.items() if k in ALLOWED_FIELDS}

@app.after_request
def security_headers(response):
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    response.headers["Cache-Control"] = "no-store"
    return response

@app.get("/")
def index():
    return render_template("index.html")

@app.get("/health")
def health():
    return jsonify({"status": "ok"})

@app.post("/api/analyze")
def analyze():
    client_ip = request.remote_addr or "unknown"
    if limited(client_ip):
        return jsonify({"success": False, "message": "Çok fazla istek gönderildi. Bir dakika sonra tekrar deneyin."}), 429

    payload = request.get_json(silent=True) or {}
    mid = str(payload.get("mid", "")).strip()

    if not re.fullmatch(r"\d{1,20}", mid):
        return jsonify({"success": False, "message": "MID yalnızca rakamlardan oluşmalıdır."}), 400

    try:
        upstream = requests.post(
            API_URL,
            headers={
                "Content-Type": "application/json",
                "Referer": API_REFERER,
                "User-Agent": "ArsenikNever/1.0"
            },
            json={"mid": int(mid)},
            timeout=HTTP_TIMEOUT
        )
        upstream.raise_for_status()
        body = upstream.json()
    except requests.Timeout:
        return jsonify({"success": False, "message": "Hedef API zaman aşımına uğradı."}), 504
    except requests.RequestException:
        app.logger.warning("Upstream API request failed")
        return jsonify({"success": False, "message": "Hedef API'ye bağlanılamadı."}), 502
    except ValueError:
        return jsonify({"success": False, "message": "Hedef API geçerli JSON döndürmedi."}), 502

    profile = body.get("data") if isinstance(body, dict) else None
    if not isinstance(profile, dict) or not profile:
        return jsonify({"success": False, "message": "Profil bulunamadı veya API erişimi reddetti."}), 404

    return jsonify({"success": True, "profile": safe_profile(profile)})

@app.errorhandler(413)
def too_large(_error):
    return jsonify({"success": False, "message": "İstek boyutu çok büyük."}), 413

if __name__ == "__main__":
    # Yerel geliştirme. Üretimde gunicorn kullanın.
    app.run(host="127.0.0.1", port=int(os.getenv("PORT", "5000")), debug=False)
