[繁體中文](README.md) | [English](README.en.md)

# live-slideshow-wall

這是一個專為**活動會場**設計的互動型照片輪播牆網頁專案。

主辦單位可以事先在本地資料夾準備好初始照片與設定，啟動服務後即可在大螢幕或投影機上自動輪播；同時也支援**現場參與者透過手機即時上傳照片、製作留言卡片與加上貼紙**。參與者送出後，新的照片與卡片會即時同步更新到輪播畫面中，讓全場所有人一起同樂。

---

## ✨ 專案特色

* **即時互動輪播**：自動偵測 `message.json` 的更新，有新照片或新卡片加入時會自動排入播放佇列。
* **參與者卡片製作**：內建上傳介面，支援自訂卡片背景模板、貼紙素材與撰寫留言。
* **自訂轉場效果**：前端動畫獨立於 `static/transitions.js`，可自由擴充想要的轉場特效。
* **原圖備份機制**：上傳合成卡片的同時，亦保留 `original_photos/` 供活動後收集高畫質原檔。
* **活動 QR Code 導引**：輪播牆右下角可放置活動專屬 QR Code，方便現場來賓直接掃碼上傳。
> **線上 Demo**：[開啟互動輪播牆展示](https://yshyang.github.io/live-slideshow-wall/)（靜態展示版，不含後端上傳功能）
---

## 📁 專案目錄結構

```text
live-slideshow-wall/
├── demo.py                     # Flask 後端主程式
├── resize.py                   # 批次縮圖腳本（將圖片縮放至 1920x1080 以下）
├── message.json                # 輪播清單設定檔
├── requirements.txt            # Python 套件清單
├── images/                     # 初始輪播照片與一般上傳照片存放處
├── uploads/                    # 參與者送出的合成卡片存放處
├── original_photos/            # 參與者上傳的原始尺寸照片備份
├── templates/
│   ├── index.html              # 參與者上傳與卡片製作頁面 (/)
│   └── slidev.html             # 現場大螢幕輪播牆頁面 (/slidev)
└── static/
    ├── transitions.js          # 輪播轉場動畫效果設定
    ├── qrcode/
    │   └── urlcode.jpg         # 輪播牆右下角顯示的 QR Code 圖片
    ├── card_background/        # 卡片背景模板（支援 png, jpg, jpeg, webp）
    └── stickers/               # 貼紙素材（支援 png, webp）
```

---

## 🚀 快速開始

### 1. 環境需求

* Python 3.8 以上版本

### 2. 安裝套件

在專案根目錄下執行：

```bash
pip install -r requirements.txt
```

### 3. 啟動服務

```bash
python demo.py
```

啟動後即可在瀏覽器開啟：

* **大螢幕輪播牆**：`http://127.0.0.1:5000/slidev`
* **參與者上傳／製作卡片頁面**：`http://127.0.0.1:5000`

> **提示**：如欲在活動現場讓外部網路（參與者的手機）連線進來，建議自行架設於伺服器上，或搭配內網穿透工具（例如 `ngrok`、`Cloudflare Tunnel` 等）將本機的 `5000` 埠對外開放。

---

## ⚙️ 活動前準備與自訂設定

### 1. 準備初始播放照片與 `message.json`

將活動前準備好的照片放入 `images/` 資料夾，並在 `message.json` 中補上對應的檔案名稱，格式如下：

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

> **效能提醒**：若原始圖片解析度過大，會消耗較多下載頻寬並影響輪播流暢度。建議先確認現場投影機或螢幕的解析度，使用內建的 `resize.py` 將 `images/` 內的圖片一律縮放至 `1920 × 1080` 以下：
>
> ```bash
> python resize.py images
> ```
>
> 縮圖完成後，再將處理好的圖片覆蓋回 `images/` 資料夾。

### 2. 更換現場 QR Code

將輪播牆右下角的 `static/qrcode/urlcode.jpg` 替換成你的活動網址 QR Code（例如透過 ngrok 產生的網址），方便當天參與者掃描進入上傳頁面。

### 3. 自訂卡片模板與貼紙

* **卡片背景**：將圖片（`.png` / `.jpg` / `.jpeg` / `.webp`）放入 `static/card_background/`，前端會自動讀取。
* **貼紙素材**：將去背圖片（`.png` / `.webp`）放入 `static/stickers/`，前端會自動讀取。
![輪播牆展示畫面](./docs/upload_sample.png)

### 4. 新增輪播轉場效果

若想增添或修改照片切換的動畫，請自行編輯 `static/transitions.js`。

---

## ⚠️ 注意事項

* **開發伺服器警告**：在單場活動現場或區網環境下可正常使用；若有長時間公開上線或高併發需求，建議改用正式 WSGI 伺服器（例如 `waitress`、`gunicorn`）。
* **上傳大小上限**：後端預設單一檔案上傳上限為 `25 MB`（可於 `demo.py` 中調整 `MAX_UPLOAD_MB`）。