import json
import os
import time
import uuid
from threading import Lock
from flask import Flask, jsonify, render_template, request, send_from_directory, url_for
from werkzeug.exceptions import RequestEntityTooLarge
from werkzeug.utils import secure_filename

app = Flask(__name__)

# 全域請求上限（25MB）：兼顧 original_photos 原檔與 uploadCard 合成圖
MAX_UPLOAD_MB = 25
app.config["MAX_CONTENT_LENGTH"] = MAX_UPLOAD_MB * 1024 * 1024

# 自動建立各自獨立的資料夾，防止目錄不存在報錯
BG_FOLDER = os.path.join(app.static_folder, "card_background")
STICKER_FOLDER = os.path.join(app.static_folder, "stickers")
UPLOAD_CARD_FOLDER = "uploads"
IMAGES_FOLDER = "images"
ORIGINAL_PHOTO_FOLDER = "original_photos"
MESSAGE_JSON_PATH = "message.json"

os.makedirs(IMAGES_FOLDER, exist_ok=True)             # /upload 網頁上傳使用
os.makedirs(UPLOAD_CARD_FOLDER, exist_ok=True)       # /uploadCard 合成卡片使用
os.makedirs(BG_FOLDER, exist_ok=True)                # 背景卡片使用
os.makedirs(STICKER_FOLDER, exist_ok=True)           # 貼紙素材使用
os.makedirs(ORIGINAL_PHOTO_FOLDER, exist_ok=True)    # 收集原尺寸照片（不限格式）

# 併發安全鎖：防止多人同時寫入 message.json 造成檔案毀損
json_lock = Lock()

CARD_ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}


def extract_ext(raw_filename: str, fallback: str = "jpg") -> str:
    safe = secure_filename(raw_filename or "")
    if "." in safe:
        ext = safe.rsplit(".", 1)[1].lower()
        if ext:
            return ext
    # 若 secure_filename 把檔名洗掉（例如純中文），退回從原檔名抓副檔名
    if "." in (raw_filename or ""):
        ext = raw_filename.rsplit(".", 1)[1].lower().strip()
        if ext.isalnum():
            return ext
    return fallback


def append_message_entry(entry: dict) -> int:
    with json_lock:
        messages = []
        if os.path.exists(MESSAGE_JSON_PATH):
            try:
                with open(MESSAGE_JSON_PATH, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    if isinstance(data, list):
                        messages = data
            except Exception:
                messages = []

        messages.append(entry)

        tmp_path = f"{MESSAGE_JSON_PATH}.{uuid.uuid4().hex}.tmp"
        with open(tmp_path, "w", encoding="utf-8") as f:
            json.dump(messages, f, ensure_ascii=False, indent=4)
        os.replace(tmp_path, MESSAGE_JSON_PATH)
        return len(messages)


@app.errorhandler(RequestEntityTooLarge)
def handle_file_too_large(e):
    return jsonify({
        "success": False,
        "message": f"檔案超過上限（最大 {MAX_UPLOAD_MB} MB）"
    }), 413


# ==========================================
# 2. 頁面與檔案讀取路由
# ==========================================

@app.route("/")
def index():
    return render_template("index.html")


@app.route("/slidev")
def new_card():
    return render_template("slidev.html")


@app.route("/message.json")
def get_json():
    if not os.path.exists(MESSAGE_JSON_PATH):
        return jsonify([])
    return send_from_directory(".", MESSAGE_JSON_PATH)


@app.route("/images/<path:filename>")
def get_image(filename):
    return send_from_directory(IMAGES_FOLDER, filename)


@app.route("/uploads/<path:filename>")
def get_uploaded_card(filename):
    return send_from_directory(UPLOAD_CARD_FOLDER, filename)


@app.route("/transitions.js")
def getJS():
    return send_from_directory("static", "transitions.js")


# ==========================================
# 3. 網頁活動與圖片上傳 API
# ==========================================

@app.route("/upload", methods=["POST"])
def upload_file():
    if "file" not in request.files:
        return jsonify({"success": False, "message": "沒有選擇檔案"}), 400

    file = request.files["file"]
    if not file or file.filename == "":
        return jsonify({"success": False, "message": "未選擇任何檔案"}), 400

    ext = extract_ext(file.filename, fallback="jpg")
    filename = f"{int(time.time())}_{uuid.uuid4().hex[:6]}.{ext}"

    file_path = os.path.join(IMAGES_FOLDER, filename)
    file.save(file_path)

    total = append_message_entry({"image": filename})
    return jsonify({"success": True, "filename": filename, "total": total})


@app.route("/api/get_backgrounds")
def get_backgrounds():
    allowed_extensions = (".png", ".jpg", ".jpeg", ".webp")
    files = sorted(
        f for f in os.listdir(BG_FOLDER) if f.lower().endswith(allowed_extensions)
    )
    bg_urls = [url_for("static", filename=f"card_background/{f}") for f in files]
    return jsonify(bg_urls)


@app.route("/uploadCard", methods=["POST"])
def upload_card():
    file = request.files.get("file")
    if not file or file.filename == "":
        return jsonify({"success": False, "message": "沒有收到檔案"}), 400

    ext = extract_ext(file.filename, fallback="png")
    if ext not in CARD_ALLOWED_EXTENSIONS:
        return jsonify({"success": False, "message": "卡片僅支援 PNG、JPG、JPEG、WebP"}), 400

    filename = f"{int(time.time())}_{uuid.uuid4().hex[:6]}_card.{ext}"
    save_path = os.path.join(UPLOAD_CARD_FOLDER, filename)
    file.save(save_path)
    append_message_entry({"card": filename, "type": "card"})

    total_count = sum(1 for entry in os.scandir(UPLOAD_CARD_FOLDER) if entry.is_file())
    return jsonify({"success": True, "filename": filename, "total": total_count})


@app.route("/api/get_stickers")
def get_stickers():
    allowed_extensions = (".png", ".webp")
    files = sorted(
        f for f in os.listdir(STICKER_FOLDER) if f.lower().endswith(allowed_extensions)
    )
    sticker_urls = [url_for("static", filename=f"stickers/{f}") for f in files]
    return jsonify(sticker_urls)


@app.route("/uploadOriginal", methods=["POST"])
def upload_original():
    file = request.files.get("file")
    if not file or file.filename == "":
        return jsonify({"success": False, "message": "沒有收到原始照片檔案"}), 400

    # 刻意不擋副檔名，盡量保留使用者上傳的原檔（含 HEIC/RAW 等）
    ext = extract_ext(file.filename, fallback="bin")
    filename = f"{int(time.time())}_{uuid.uuid4().hex[:6]}_original.{ext}"

    save_path = os.path.join(ORIGINAL_PHOTO_FOLDER, filename)
    file.save(save_path)

    return jsonify({"success": True, "filename": filename})


# ==========================================
# 5. 啟動伺服器
# ==========================================

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=False)
