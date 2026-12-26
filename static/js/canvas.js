/* =========================================================
   canvas.js - 畫布渲染、圖層管理與控制框繪製
   ========================================================= */

// 預設全域變數與物件配置 (使用安全宣告避免重複報錯)
window.stickerConfig = window.stickerConfig || {
    img: null,
    x: 0,
    y: 0,
    scale: 1,
    angle: 0,
    width: 0,
    height: 0
};

// 記錄渲染順序 (預設：照片 -> 文字 -> 貼紙)
window.renderOrder = window.renderOrder || ['photo', 'text', 'sticker'];

// 安全宣告控制點尺寸，避免 SyntaxError
window.HANDLE_SIZE = window.HANDLE_SIZE || 16;

// 快取字型大小計算結果，避免每次拖曳/重繪都重複跑二分搜
let _fontFitCacheKey = '';
let _cachedFontSize = null;

function invalidateFontFitCache() {
    _fontFitCacheKey = '';
    _cachedFontSize = null;
}

// 自動調整字型大小
function autoFitFontSize() {
    if (typeof ctx === 'undefined' || !ctx) return;
    if (typeof textConfig === 'undefined' || !textConfig || !textConfig.content) return;

    const minSize = typeof MIN_FONT_SIZE !== 'undefined' ? MIN_FONT_SIZE : 16;
    const fontFamily = textConfig.fontFamily || 'sans-serif';
    const boxW = Math.max(1, textConfig.width || 1);
    const boxH = Math.max(1, textConfig.height || 1);
    const cacheKey = `${textConfig.content}\0${fontFamily}\0${boxW}\0${boxH}\0${minSize}`;

    if (cacheKey === _fontFitCacheKey && _cachedFontSize !== null) {
        textConfig.fontSize = _cachedFontSize;
        return;
    }

    let low = minSize;
    let high = 250;
    let bestSize = minSize;

    while (low <= high) {
        const mid = Math.floor((low + high) / 2);
        ctx.font = `bold ${mid}px ${fontFamily}`;

        const lines = getWrappedLines(textConfig.content, boxW);
        const totalHeight = lines.length * (mid * 1.2);

        if (totalHeight <= boxH) {
            bestSize = mid;
            low = mid + 1;
        } else {
            high = mid - 1;
        }
    }

    const finalSize = Math.max(bestSize, minSize);
    textConfig.fontSize = finalSize;
    _fontFitCacheKey = cacheKey;
    _cachedFontSize = finalSize;
}

// 自動換行邏輯
function getWrappedLines(text, maxWidth) {
    if (!text) return [];
    if (typeof ctx === 'undefined' || !ctx) return text.split('\n');

    const paragraphs = text.split('\n');
    const lines = [];

    paragraphs.forEach(paragraph => {
        const words = Array.from(paragraph);
        let currentLine = '';

        for (let i = 0; i < words.length; i++) {
            const testLine = currentLine + words[i];
            const metrics = ctx.measureText(testLine);
            if (metrics.width > maxWidth && i > 0) {
                lines.push(currentLine);
                currentLine = words[i];
            } else {
                currentLine = testLine;
            }
        }
        lines.push(currentLine);
    });

    return lines;
}

// 重置文字位置
function resetTextPos() {
    if (typeof canvas === 'undefined' || !canvas.width || !canvas.height) return;
    if (typeof textConfig === 'undefined' || !textConfig) return;

    textConfig.x = canvas.width / 2;
    textConfig.y = canvas.height * 0.35;
    textConfig.width = canvas.width * 0.75;
    textConfig.height = canvas.height * 0.25;
    textConfig.angle = 0;

    invalidateFontFitCache();
    autoFitFontSize();
    if (typeof checkCanUpload === 'function') checkCanUpload();
    drawCanvas();
}

// 取得局部座標系下的控制點位置 (四角 + 旋轉點)
function getLocalHandlePositions(w, h) {
    const halfW = w / 2;
    const halfH = h / 2;
    return {
        tl: { x: -halfW, y: -halfH },
        tr: { x: halfW, y: -halfH },
        bl: { x: -halfW, y: halfH },
        br: { x: halfW, y: halfH },
        rotate: { x: 0, y: -halfH - 25 }
    };
}

// 繪製物件選取控制框與四角控制點
function drawTransformControls(w, h, type) {
    ctx.save();

    ctx.strokeStyle = type === 'text' ? '#3b82f6' : (type === 'sticker' ? '#10b981' : '#e94560');
    ctx.lineWidth = Math.max(2, canvas.width / 300);

    // 1. 畫矩形框線
    ctx.strokeRect(-w / 2, -h / 2, w, h);

    const handles = getLocalHandlePositions(w, h);
    const handleRadius = window.HANDLE_SIZE / 2;

    // 2. 畫四角縮放控制圓點
    ctx.fillStyle = '#ffffff';
    ['tl', 'tr', 'bl', 'br'].forEach(key => {
        const p = handles[key];
        ctx.beginPath();
        ctx.arc(p.x, p.y, handleRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    });

    // 3. 畫頂部旋轉控制點與連接線
    const r = handles.rotate;
    ctx.beginPath();
    ctx.moveTo(0, -h / 2);
    ctx.lineTo(r.x, r.y);
    ctx.stroke();

    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(r.x, r.y, handleRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
}

// 🌟 當選擇某個物件時，自動將該物件拉到渲染順序的最頂層 (Top Layer)
function bringToFront(objectType) {
    if (!renderOrder.includes(objectType)) return;
    renderOrder = renderOrder.filter(item => item !== objectType);
    renderOrder.push(objectType);
}

// 繪製「照片」子函數
function drawPhotoLayer(isExporting) {
    if (typeof userImg === 'undefined' || !userImg) return;
    ctx.save();
    ctx.translate(photoX, photoY);
    ctx.rotate(typeof photoAngle !== 'undefined' ? photoAngle : 0);

    const pScale = typeof photoScale !== 'undefined' ? photoScale : 1;
    const w = userImg.width * pScale;
    const h = userImg.height * pScale;
    ctx.drawImage(userImg, -w / 2, -h / 2, w, h);

    if (!isExporting && typeof selectedObject !== 'undefined' && selectedObject === 'photo') {
        drawTransformControls(w, h, 'photo');
    }
    ctx.restore();
}

// 繪製「文字」子函數
function drawTextLayer(isExporting) {
    if (typeof textConfig === 'undefined' || !textConfig || !textConfig.content) return;
    ctx.save();
    ctx.translate(textConfig.x, textConfig.y);
    ctx.rotate(textConfig.angle || 0);

    autoFitFontSize();

    const fontSize = textConfig.fontSize || 24;
    ctx.font = `bold ${fontSize}px ${textConfig.fontFamily || 'sans-serif'}`;
    ctx.fillStyle = textConfig.color || '#000000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const lines = getWrappedLines(textConfig.content, textConfig.width);
    const lineHeight = fontSize * 1.25;
    const startY = -((lines.length - 1) * lineHeight) / 2;

    lines.forEach((line, i) => {
        ctx.fillText(line, 0, startY + i * lineHeight);
    });

    if (!isExporting && typeof selectedObject !== 'undefined' && selectedObject === 'text') {
        drawTransformControls(textConfig.width, textConfig.height, 'text');
    }

    ctx.restore();
}

// 繪製「Sticker 貼紙」子函數
function drawStickerLayer(isExporting) {
    if (!stickerConfig || !stickerConfig.img) return;
    ctx.save();
    ctx.translate(stickerConfig.x, stickerConfig.y);
    ctx.rotate(stickerConfig.angle || 0);

    const w = stickerConfig.width * stickerConfig.scale;
    const h = stickerConfig.height * stickerConfig.scale;
    ctx.drawImage(stickerConfig.img, -w / 2, -h / 2, w, h);

    if (!isExporting && typeof selectedObject !== 'undefined' && selectedObject === 'sticker') {
        drawTransformControls(w, h, 'sticker');
    }
    ctx.restore();
}

// 🎨 繪製完整 Canvas 畫布 (按圖層動態順序繪製)
function drawCanvas(isExporting = false) {
    if (typeof ctx === 'undefined' || !ctx || typeof canvas === 'undefined' || !canvas) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. 底圖（永遠最底層）
    if (typeof currentBgImg !== 'undefined' && currentBgImg && currentBgImg.complete && currentBgImg.width > 0) {
        ctx.drawImage(currentBgImg, 0, 0, canvas.width, canvas.height);
    }

    // 2. 依照 renderOrder 動態決定繪製順序
    renderOrder.forEach(layer => {
        if (layer === 'photo') drawPhotoLayer(isExporting);
        if (layer === 'text') drawTextLayer(isExporting);
        if (layer === 'sticker') drawStickerLayer(isExporting);
    });
}
