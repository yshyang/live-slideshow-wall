[繁體中文](README.md) | [English](README.en.md)

# live-slideshow-wall

An interactive photo slideshow wall web application designed for **live events and venues**.

Event organizers can prepare initial photos and configurations in a local folder, start the service, and automatically play them on a big screen or projector. At the same time, **attendees can upload photos in real time via their smartphones, create message cards, and add stickers**. Once submitted, new photos and cards are synchronized and displayed on the slideshow wall instantly for everyone to enjoy.

---

## ✨ Features

* **Real-Time Interactive Slideshow**: Automatically detects updates in `message.json` and queues newly uploaded photos or cards for playback.
* **Attendee Card Creator**: Built-in upload interface supporting customizable card background templates, sticker assets, and personal messages.
* **Customizable Transitions**: Frontend animations are isolated in `static/transitions.js`, making it easy to add or modify transition effects.
* **Original Photo Backup**: While generating and uploading composite cards, original photos are also saved to `original_photos/` for high-resolution collection after the event.
* **Event QR Code Guide**: Display a custom QR code at the bottom-right corner of the slideshow wall so guests can easily scan and upload.
> **Live Demo**: [Open the interactive slideshow wall demo](https://<your-username>.github.io/live-slideshow-wall/) (static demo only, backend upload features excluded)
---

## 📁 Project Structure

```text
live-slideshow-wall/
├── demo.py                     # Flask backend main application
├── resize.py                   # Batch resize script (scales images down to 1920x1080 or below)
├── message.json                # Slideshow playlist configuration file
├── requirements.txt            # Python dependencies
├── images/                     # Initial slideshow photos and regular uploads
├── uploads/                    # Composite cards submitted by attendees
├── original_photos/            # Backup of original full-size uploaded photos
├── templates/
│   ├── index.html              # Attendee upload & card creator page (/)
│   └── slidev.html             # Big screen slideshow wall page (/slidev)
└── static/
    ├── transitions.js          # Slideshow transition animation effects
    ├── qrcode/
    │   └── urlcode.jpg         # QR code image displayed at the bottom-right corner
    ├── card_background/        # Card background templates (supports png, jpg, jpeg, webp)
    └── stickers/               # Sticker assets (supports png, webp)
```

---

## 🚀 Quick Start

### 1. Prerequisites

* Python 3.8 or higher

### 2. Install Dependencies

Run the following command in the project root directory:

```bash
pip install -r requirements.txt
```

### 3. Start the Server

```bash
python demo.py
```

Once running, open the following URLs in your browser:

* **Slideshow Wall (Big Screen)**: `http://127.0.0.1:5000/slidev`
* **Upload / Card Creator Page (Attendees)**: `http://127.0.0.1:5000`

> **Tip**: To allow external access (e.g., attendees' smartphones) during an event, deploy it on a server or use a tunneling tool (such as `ngrok` or `Cloudflare Tunnel`) to expose local port `5000`.

---

## ⚙️ Event Preparation & Customization

### 1. Prepare Initial Photos and `message.json`

Place your pre-event photos in the `images/` folder and list their filenames in `message.json` using the following format:

```json
[
    {
        "image": "image00001.png"
    },
    {
        "image": "image00002.png"
    }
]
```

> **Performance Note**: High-resolution original images consume significant bandwidth and may affect playback smoothness. Check the resolution of your venue's projector or screen beforehand, and use the included `resize.py` script to scale all images in `images/` down to `1920 × 1080` or below:
>
> ```bash
> python resize.py images
> ```
>
> After resizing, overwrite the `images/` folder with the processed images.

### 2. Replace the QR Code

Replace `static/qrcode/urlcode.jpg` with the QR code linking to your event URL (such as your ngrok URL) so attendees can scan and access the upload page.

### 3. Customize Card Templates & Stickers

* **Card Backgrounds**: Place images (`.png` / `.jpg` / `.jpeg` / `.webp`) in `static/card_background/`. They will be loaded automatically.
* **Stickers**: Place transparent images (`.png` / `.webp`) in `static/stickers/`. They will be loaded automatically.
![Slideshow wall demo](./docs/upload_sample.png)

### 4. Add Transition Effects

To add or customize slide transition animations, edit `static/transitions.js`.

---

## ⚠️ Notes

* **Development Server Warning**: Flask's built-in development server works fine for single live events or local networks. For long-term public deployment or high concurrency, use a production WSGI server (such as `waitress` or `gunicorn`).
* **Upload Size Limit**: The backend enforces a default limit of `25 MB` per file (adjustable via `MAX_UPLOAD_MB` in `demo.py`).