window.onload = async () => {
    // 載入貼紙選單
    loadStickerOptions();

    // 綁定 DOM 事件
    bindEvents();

    // 載入背景選單
    try {
        const res = await fetch('/api/get_backgrounds?t=' + new Date().getTime());
        const bgImages = await res.json();
        renderBgSelector(bgImages);
    } catch (e) {
        console.error("無法取得背景圖片清單：", e);
    }

    document.fonts.ready.then(() => {
        drawCanvas();
    });
};

function bindEvents() {
    // 1. 文字輸入時：將文字置頂
    document.getElementById('blessingText').addEventListener('input', (e) => {
        textConfig.content = e.target.value;
        selectedObject = 'text';
        if (typeof bringToFront === 'function') bringToFront('text');
        if (typeof autoFitFontSize === 'function') autoFitFontSize();
        if (typeof drawCanvas === 'function') drawCanvas();
        checkCanUpload();
    });

    // 2. 字體變更時：將文字置頂
    document.getElementById('fontFamilySelect').addEventListener('change', (e) => {
        textConfig.fontFamily = e.target.value;
        selectedObject = 'text';
        if (typeof bringToFront === 'function') bringToFront('text');
        document.fonts.ready.then(() => {
            if (typeof autoFitFontSize === 'function') autoFitFontSize();
            if (typeof drawCanvas === 'function') drawCanvas();
        });
    });

    // 3. 文字顏色變更時：將文字置頂
    const textColorPicker = document.getElementById('textColor');
    const handleColorChange = (e) => {
        textConfig.color = e.target.value;
        selectedObject = 'text';
        if (typeof bringToFront === 'function') bringToFront('text');
        if (typeof drawCanvas === 'function') drawCanvas();
    };
    textColorPicker.addEventListener('input', handleColorChange);
    textColorPicker.addEventListener('change', handleColorChange);

    // 檔案選擇
    document.getElementById('photoInput').addEventListener('change', loadUserPhoto);

    // 上傳按鈕
    document.getElementById('uploadBtn').addEventListener('click', uploadPhoto);

    // Canvas 觸控/滑鼠事件
    canvas.addEventListener('mousedown', startAction);
    canvas.addEventListener('mousemove', doAction);
    window.addEventListener('mouseup', stopAction);

    canvas.addEventListener('touchstart', startAction, { passive: false });
    canvas.addEventListener('touchmove', doAction, { passive: false });
    window.addEventListener('touchend', stopAction);

    /* =========================================================
       快速工具按鈕功能綁定（已移除重複綁定）
       ========================================================= */

    // 1. 🎯 文字置中
    const resetTextBtn = document.getElementById('resetTextBtn');
    if (resetTextBtn) {
        resetTextBtn.addEventListener('click', () => {
            if (typeof resetTextPos === 'function') {
                resetTextPos();
            }
        });
    }

    // 2. 🔤 文字放大
    const textZoomInBtn = document.getElementById('textZoomInBtn');
    if (textZoomInBtn) {
        textZoomInBtn.addEventListener('click', () => {
            if (typeof textConfig !== 'undefined' && textConfig) {
                textConfig.width *= 1.1;
                textConfig.height *= 1.1;
                if (typeof autoFitFontSize === 'function') autoFitFontSize();
                if (typeof drawCanvas === 'function') drawCanvas();
            }
        });
    }

    // 3. 🔤 文字縮小
    const textZoomOutBtn = document.getElementById('textZoomOutBtn');
    if (textZoomOutBtn) {
        textZoomOutBtn.addEventListener('click', () => {
            if (typeof textConfig !== 'undefined' && textConfig) {
                textConfig.width = Math.max(50, textConfig.width * 0.9);
                textConfig.height = Math.max(30, textConfig.height * 0.9);
                if (typeof autoFitFontSize === 'function') autoFitFontSize();
                if (typeof drawCanvas === 'function') drawCanvas();
            }
        });
    }

    // 4. 🗑️ 移除貼紙
    const removeStickerBtn = document.getElementById('removeStickerBtn');
    if (removeStickerBtn) {
        removeStickerBtn.addEventListener('click', () => {
            if (typeof stickerConfig !== 'undefined' && stickerConfig) {
                stickerConfig.img = null;
                stickerConfig.x = 0;
                stickerConfig.y = 0;
                stickerConfig.scale = 1;
            }
            if (typeof selectedObject !== 'undefined' && selectedObject === 'sticker') {
                window.selectedObject = null;
            }
            document.querySelectorAll('#stickerSelector .sticker-option').forEach(el => el.classList.remove('active'));
            removeStickerBtn.style.display = 'none';
            if (typeof drawCanvas === 'function') drawCanvas();
        });
    }

    // 5. 🖼️ 照片放大
    const photoZoomInBtn = document.getElementById('photoZoomInBtn');
    if (photoZoomInBtn) {
        photoZoomInBtn.addEventListener('click', () => {
            if (typeof userImg !== 'undefined' && userImg) {
                photoScale = (typeof photoScale !== 'undefined' ? photoScale : 1) * 1.15;
                if (typeof drawCanvas === 'function') drawCanvas();
            }
        });
    }

    // 6. 🖼️ 照片縮小
    const photoZoomOutBtn = document.getElementById('photoZoomOutBtn');
    if (photoZoomOutBtn) {
        photoZoomOutBtn.addEventListener('click', () => {
            if (typeof userImg !== 'undefined' && userImg) {
                const currentScale = typeof photoScale !== 'undefined' ? photoScale : 1;
                photoScale = Math.max(0.05, currentScale * 0.85);
                if (typeof drawCanvas === 'function') drawCanvas();
            }
        });
    }
}

function renderBgSelector(bgImages) {
    const selector = document.getElementById('bgSelector');
    if (!selector) return;
    selector.innerHTML = '';

    if (!bgImages || bgImages.length === 0) {
        selector.innerHTML = '<span class="loading-text">⚠️ 無背景圖片</span>';
        return;
    }

    bgImages.forEach((src, index) => {
        const img = document.createElement('img');
        img.src = src;
        img.className = 'bg-option' + (index === 0 ? ' active' : '');
        img.onclick = () => selectBackground(src, img);
        selector.appendChild(img);
    });

    if (bgImages.length > 0) {
        document.getElementById('canvasContainer').style.display = 'block';
        setCanvasBackground(bgImages[0]);
    }
}

function selectBackground(src, element) {
    document.querySelectorAll('.bg-option').forEach(el => el.classList.remove('active'));
    element.classList.add('active');
    setCanvasBackground(src);
}

function setCanvasBackground(src) {
    currentBgImg = new Image();
    currentBgImg.crossOrigin = 'Anonymous';
    currentBgImg.src = src;
    currentBgImg.onload = () => {
        canvas.width = currentBgImg.width;
        canvas.height = currentBgImg.height;

        resetTextPos();

        if (userImg) {
            initUserPhotoScaleAndPos();
        }
        drawCanvas();
    };
}

function triggerColorPicker() {
    const picker = document.getElementById('textColor');
    if (picker.showPicker) {
        picker.showPicker();
    } else {
        picker.click();
    }
}

function loadUserPhoto(event) {
    const file = event.target.files[0];
    const status = document.getElementById('status');
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        const img = new Image();
        img.onload = () => {
            userImg = img;
            document.getElementById('canvasContainer').style.display = 'block';
            document.getElementById('labelText').innerText = "已選擇：" + file.name;
            document.getElementById('photoTools').style.display = 'flex';
            if (status) status.innerText = "";

            selectedObject = 'photo';
            initUserPhotoScaleAndPos();
            drawCanvas();
            checkCanUpload();
        };
        img.onerror = () => {
            // 例如瀏覽器無法直接解碼的 HEIC 格式，仍允許使用者保留原檔上傳
            userImg = null;
            document.getElementById('labelText').innerText = "已選擇（無法預覽）：" + file.name;
            document.getElementById('photoTools').style.display = 'none';
            if (status) {
                status.innerText = "⚠️ 此圖片格式無法在瀏覽器預覽，但送出時仍會上傳原檔至伺服器";
                status.style.color = "#fbbf24";
            }
            checkCanUpload();
        };
        img.src = e.target.result;
    };
    reader.onerror = () => {
        if (status) {
            status.innerText = "❌ 讀取照片檔案失敗，請重新選擇";
            status.style.color = "#f87171";
        }
    };
    reader.readAsDataURL(file);
}

function initUserPhotoScaleAndPos() {
    if (!userImg || canvas.width === 0 || canvas.height === 0) return;

    const maxW = canvas.width * 0.55;
    const maxH = canvas.height * 0.55;

    photoScale = Math.min(maxW / userImg.width, maxH / userImg.height);
    photoAngle = 0;
    photoX = canvas.width / 2;
    photoY = canvas.height * 0.68;
}

function checkCanUpload() {
    const btn = document.getElementById('uploadBtn');
    const photoInput = document.getElementById('photoInput');
    const hasFile = !!(photoInput && photoInput.files && photoInput.files[0]);
    const hasPhoto = userImg !== null || hasFile;
    const hasText = textConfig.content && textConfig.content.trim().length > 0;
    btn.disabled = !(hasPhoto || hasText);
}

async function uploadPhoto() {
    const btn = document.getElementById('uploadBtn');
    const status = document.getElementById('status');
    btn.disabled = true;
    status.innerText = "正在處理並上傳中...";
    status.style.color = "#aaa";

    try {
        // 1. 如果使用者有選擇原始照片，先上傳原尺寸照片（保留原檔）
        const photoInput = document.getElementById('photoInput');
        if (photoInput && photoInput.files && photoInput.files[0]) {
            const originalFile = photoInput.files[0];
            const originalFormData = new FormData();
            originalFormData.append('file', originalFile);

            const originalRes = await fetch('/uploadOriginal', {
                method: 'POST',
                body: originalFormData
            });
            const originalResult = await originalRes.json();
            if (!originalResult.success) {
                console.warn("原尺寸照片上傳可能發生問題:", originalResult.message);
            }
        }

        // 2. 接著上傳合成好的卡片（固定轉為 JPG 並壓縮品質 0.88）
        drawCanvas(true);

        const blob = await new Promise((resolve) => {
            canvas.toBlob(resolve, 'image/jpeg', 0.88);
        });

        if (!blob) {
            throw new Error("畫布匯出 JPG 失敗，請確認圖片來源沒有跨域限制");
        }

        const formData = new FormData();
        formData.append('file', blob, 'blessing_card.jpg');

        const response = await fetch('/upload', {
            method: 'POST',
            body: formData
        });

        const result = await response.json();

        if (result.success) {
            status.innerText = `🎉 上傳成功！現共有 ${result.total} 張照片`;
            status.style.color = "#4ade80";
            btn.disabled = false;
        } else {
            status.innerText = "❌ 上傳失敗：" + result.message;
            status.style.color = "#f87171";
            btn.disabled = false;
        }

    } catch (e) {
        console.error(e);
        status.innerText = "❌ 發生錯誤：" + (e.message || "請稍後再試");
        status.style.color = "#f87171";
        btn.disabled = false;
    } finally {
        drawCanvas(false);
    }
}

// 貼紙選單 API 抓取
function loadStickerOptions() {
    fetch('/api/get_stickers')
        .then(res => res.json())
        .then(urls => {
            const selector = document.getElementById('stickerSelector');
            if (!selector) return;
            selector.innerHTML = '';

            if (urls.length === 0) {
                selector.innerHTML = '<span class="loading-text">尚無可用的貼紙</span>';
                return;
            }

            urls.forEach(url => {
                const item = document.createElement('div');
                item.className = 'sticker-option';
                item.innerHTML = `<img src="${url}" alt="sticker">`;

                item.onclick = function() {
                    document.querySelectorAll('#stickerSelector .sticker-option').forEach(el => el.classList.remove('active'));
                    item.classList.add('active');
                    loadStickerToCanvas(url);
                };
                selector.appendChild(item);
            });
        })
        .catch(() => {
            const selector = document.getElementById('stickerSelector');
            if (selector) selector.innerHTML = '<span class="loading-text">貼紙載入失敗</span>';
        });
}

// 載入貼紙至 Canvas 畫布
function loadStickerToCanvas(url) {
    const imgObj = new Image();
    imgObj.crossOrigin = 'Anonymous';
    imgObj.src = url;

    imgObj.onload = function() {
        stickerConfig.img = imgObj;
        stickerConfig.width = imgObj.width;
        stickerConfig.height = imgObj.height;

        const maxStickerDim = Math.max(imgObj.width, imgObj.height);
        const targetSize = Math.min(canvas.width * 0.5, canvas.height * 0.5);
        stickerConfig.scale = targetSize / maxStickerDim;

        stickerConfig.x = canvas.width / 2;
        stickerConfig.y = canvas.height / 2;
        stickerConfig.angle = 0;

        selectedObject = 'sticker';
        if (typeof bringToFront === 'function') {
            bringToFront('sticker');
        }

        drawCanvas();

        const removeBtn = document.getElementById('removeStickerBtn');
        if (removeBtn) removeBtn.style.display = 'inline-block';
    };
}
