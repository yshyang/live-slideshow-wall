/* =========================================================
   interaction.js - 畫布物件互動（選取、拖曳、縮放、旋轉與置頂）
   ========================================================= */

// 防重複宣告的全域狀態控制
window.isDraggingText = window.isDraggingText || false;
window.isResizingText = window.isResizingText || false;
window.isRotatingText = window.isRotatingText || false;

window.isDraggingPhoto = window.isDraggingPhoto || false;
window.isResizingPhoto = window.isResizingPhoto || false;
window.isRotatingPhoto = window.isRotatingPhoto || false;

window.isDraggingSticker = window.isDraggingSticker || false;
window.isResizingSticker = window.isResizingSticker || false;
window.isRotatingSticker = window.isRotatingSticker || false;

window.lastPointerPos = window.lastPointerPos || { x: 0, y: 0 };

// 1. 取得 Canvas 相對座標系統
function getCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
        x: (clientX - rect.left) * (canvas.width / rect.width),
        y: (clientY - rect.top) * (canvas.height / rect.height)
    };
}

// 2. 將畫布絕對座標轉為物件內部的局部相對座標 (考慮旋轉)
function getLocalCoords(x, y, objX, objY, angle = 0) {
    const dx = x - objX;
    const dy = y - objY;
    const rad = -angle; // 逆向旋轉還原
    return {
        x: dx * Math.cos(rad) - dy * Math.sin(rad),
        y: dx * Math.sin(rad) + dy * Math.cos(rad)
    };
}

// 3. 判斷點擊是否落在四角控制點範圍內
function isHitCornerHandle(rx, ry, w, h, handleSize = 36) {
    const halfW = w / 2;
    const halfH = h / 2;
    const corners = [
        { x: -halfW, y: -halfH }, // 左上
        { x: halfW, y: -halfH },  // 右上
        { x: -halfW, y: halfH },  // 左下
        { x: halfW, y: halfH }    // 右下
    ];

    for (let c of corners) {
        if (Math.hypot(rx - c.x, ry - c.y) <= handleSize) {
            return true;
        }
    }
    return false;
}

// 4. 判斷點擊是否落在上方「旋轉控制點」範圍內
function isHitRotateHandle(rx, ry, h, handleSize = 36, offset = 30) {
    const halfH = h / 2;
    // 旋轉點位於物件上方中心外延伸 offset 的位置
    const rotateHandleY = -halfH - offset;
    return Math.hypot(rx, ry - rotateHandleY) <= handleSize;
}

// 5. 按下 (MouseDown / TouchStart)
function startAction(e) {
    const pos = getCanvasCoords(e);
    window.lastPointerPos = pos;
    const hitSize = 40; // 四角與旋轉點熱區範圍

    // --- A. 貼紙判斷 (Sticker) ---
    if (typeof stickerConfig !== 'undefined' && stickerConfig && stickerConfig.img) {
        const w = stickerConfig.width * stickerConfig.scale;
        const h = stickerConfig.height * stickerConfig.scale;
        const local = getLocalCoords(pos.x, pos.y, stickerConfig.x, stickerConfig.y, stickerConfig.angle || 0);

        if (selectedObject === 'sticker') {
            // 旋轉點判斷
            if (isHitRotateHandle(local.x, local.y, h, hitSize)) {
                window.isRotatingSticker = true;
                if (typeof bringToFront === 'function') bringToFront('sticker');
                drawCanvas();
                if (e.cancelable) e.preventDefault();
                return;
            }
            // 四角縮放判斷
            if (isHitCornerHandle(local.x, local.y, w, h, hitSize)) {
                window.isResizingSticker = true;
                if (typeof bringToFront === 'function') bringToFront('sticker');
                drawCanvas();
                if (e.cancelable) e.preventDefault();
                return;
            }
        }

        // 主體拖曳判斷
        if (Math.abs(local.x) <= w / 2 && Math.abs(local.y) <= h / 2) {
            selectedObject = 'sticker';
            window.isDraggingSticker = true;
            if (typeof bringToFront === 'function') bringToFront('sticker');
            drawCanvas();
            if (e.cancelable) e.preventDefault();
            return;
        }
    }

    // --- B. 文字判斷 (Text) ---
    if (typeof textConfig !== 'undefined' && textConfig && textConfig.content) {
        const w = textConfig.width;
        const h = textConfig.height;
        const local = getLocalCoords(pos.x, pos.y, textConfig.x, textConfig.y, textConfig.angle || 0);

        if (selectedObject === 'text') {
            // 旋轉點判斷
            if (isHitRotateHandle(local.x, local.y, h, hitSize)) {
                window.isRotatingText = true;
                if (typeof bringToFront === 'function') bringToFront('text');
                drawCanvas();
                if (e.cancelable) e.preventDefault();
                return;
            }
            // 四角縮放判斷
            if (isHitCornerHandle(local.x, local.y, w, h, hitSize)) {
                window.isResizingText = true;
                if (typeof bringToFront === 'function') bringToFront('text');
                drawCanvas();
                if (e.cancelable) e.preventDefault();
                return;
            }
        }

        // 主體拖曳判斷
        if (Math.abs(local.x) <= w / 2 && Math.abs(local.y) <= h / 2) {
            selectedObject = 'text';
            window.isDraggingText = true;
            if (typeof bringToFront === 'function') bringToFront('text');
            drawCanvas();
            if (e.cancelable) e.preventDefault();
            return;
        }
    }

    // --- C. 使用者照片判斷 (Photo) ---
    if (typeof userImg !== 'undefined' && userImg) {
        const pScale = typeof photoScale !== 'undefined' ? photoScale : 1;
        const pX = typeof photoX !== 'undefined' ? photoX : 0;
        const pY = typeof photoY !== 'undefined' ? photoY : 0;
        const pAngle = typeof photoAngle !== 'undefined' ? photoAngle : 0;
        const w = userImg.width * pScale;
        const h = userImg.height * pScale;

        const local = getLocalCoords(pos.x, pos.y, pX, pY, pAngle);

        if (selectedObject === 'photo') {
            // 旋轉點判斷
            if (isHitRotateHandle(local.x, local.y, h, hitSize)) {
                window.isRotatingPhoto = true;
                if (typeof bringToFront === 'function') bringToFront('photo');
                drawCanvas();
                if (e.cancelable) e.preventDefault();
                return;
            }
            // 四角縮放判斷
            if (isHitCornerHandle(local.x, local.y, w, h, hitSize)) {
                window.isResizingPhoto = true;
                if (typeof bringToFront === 'function') bringToFront('photo');
                drawCanvas();
                if (e.cancelable) e.preventDefault();
                return;
            }
        }

        // 主體拖曳判斷
        if (Math.abs(local.x) <= w / 2 && Math.abs(local.y) <= h / 2) {
            selectedObject = 'photo';
            window.isDraggingPhoto = true;
            if (typeof bringToFront === 'function') bringToFront('photo');
            drawCanvas();
            if (e.cancelable) e.preventDefault();
            return;
        }
    }

    // --- D. 點擊空白處取消選取 ---
    selectedObject = null;
    drawCanvas();
}

// 6. 移動 (MouseMove / TouchMove)
function doAction(e) {
    if (!window.isDraggingSticker && !window.isResizingSticker && !window.isRotatingSticker &&
        !window.isDraggingText && !window.isResizingText && !window.isRotatingText &&
        !window.isDraggingPhoto && !window.isResizingPhoto && !window.isRotatingPhoto) return;

    const pos = getCanvasCoords(e);
    const dx = pos.x - window.lastPointerPos.x;
    const dy = pos.y - window.lastPointerPos.y;

    // 計算距離變化量 (縮放用)
    function getDistanceChange(centerX, centerY) {
        const prevDist = Math.hypot(window.lastPointerPos.x - centerX, window.lastPointerPos.y - centerY);
        const currDist = Math.hypot(pos.x - centerX, pos.y - centerY);
        return currDist - prevDist;
    }

    // 計算旋轉角度 (旋轉用，+Math.PI/2 修正為頂部 12 點鐘方向為基準)
    function getAngle(centerX, centerY) {
        return Math.atan2(pos.y - centerY, pos.x - centerX) + Math.PI / 2;
    }

    // A. 文字處理
    if (window.isDraggingText) {
        textConfig.x += dx;
        textConfig.y += dy;
    } else if (window.isResizingText) {
        // 為了支援旋轉後的文字框，將滑鼠/手指的移動量（dx, dy）轉換為文字物件的局部座標變化量
        const angle = textConfig.angle || 0;
        const localDx = dx * Math.cos(-angle) - dy * Math.sin(-angle);
        const localDy = dx * Math.sin(-angle) + dy * Math.cos(-angle);

        // 獨立調整長寬：手指往右（局部 X 軸）變寬，往下（局部 Y 軸）變高
        textConfig.width = Math.max(80, textConfig.width + localDx * 2);
        textConfig.height = Math.max(40, textConfig.height + localDy * 2);
        
        if (typeof autoFitFontSize === 'function') autoFitFontSize();
    } else if (window.isRotatingText) {
        textConfig.angle = getAngle(textConfig.x, textConfig.y);
    }

    // B. 照片處理
    else if (window.isDraggingPhoto) {
        photoX += dx;
        photoY += dy;
    } else if (window.isResizingPhoto) {
        const distChange = getDistanceChange(photoX, photoY);
        const currentW = userImg.width * photoScale;
        const newW = Math.max(50, currentW + distChange * 2);
        photoScale = newW / userImg.width;
    } else if (window.isRotatingPhoto) {
        photoAngle = getAngle(photoX, photoY);
    }

    // C. 貼紙處理
    else if (window.isDraggingSticker) {
        stickerConfig.x += dx;
        stickerConfig.y += dy;
    } else if (window.isResizingSticker) {
        const distChange = getDistanceChange(stickerConfig.x, stickerConfig.y);
        const currentW = stickerConfig.width * stickerConfig.scale;
        const newW = Math.max(50, currentW + distChange * 2);
        stickerConfig.scale = newW / stickerConfig.width;
    } else if (window.isRotatingSticker) {
        stickerConfig.angle = getAngle(stickerConfig.x, stickerConfig.y);
    }

    window.lastPointerPos = pos;
    drawCanvas();
    if (e.cancelable) e.preventDefault();
}

// 7. 放開 (MouseUp / TouchEnd)
function stopAction() {
    window.isDraggingSticker = false;
    window.isResizingSticker = false;
    window.isRotatingSticker = false;

    window.isDraggingText = false;
    window.isResizingText = false;
    window.isRotatingText = false;

    window.isDraggingPhoto = false;
    window.isResizingPhoto = false;
    window.isRotatingPhoto = false;
}