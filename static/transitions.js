/**
 * 轉場效果基底 Interface
 */
class Transition {
    constructor(name) {
        this.name = name;
    }

    render(ctx, canvas, currentImg, nextImg, progress, drawImageFit, bgStyle) {
        throw new Error("Method 'render()' must be implemented.");
    }
}

// 1. 雙階段平移轉場
class SlideTransition extends Transition {
    constructor() {
        super('Slide Out then In');
    }

    render(ctx, canvas, currentImg, nextImg, progress, drawImageFit, bgStyle) {
        ctx.fillStyle = bgStyle;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        if (progress < 0.5) {
            const p1 = progress * 2;
            const offsetX = p1 * canvas.width;

            ctx.save();
            ctx.translate(-offsetX, 0);
            drawImageFit(currentImg);
            ctx.restore();
        } else {
            const p2 = (progress - 0.5) * 2;
            const offsetX = (1 - p2) * canvas.width;

            ctx.save();
            ctx.translate(offsetX, 0);
            drawImageFit(nextImg);
            ctx.restore();
        }
    }
}

// 2. 圓形旋轉掃描轉場
class RadarSweepTransition extends Transition {
    constructor() {
        super('Radar Sweep');
    }

    render(ctx, canvas, currentImg, nextImg, progress, drawImageFit, bgStyle) {
        drawImageFit(currentImg);

        ctx.save();
        ctx.beginPath();
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const radius = Math.sqrt(centerX * centerX + centerY * centerY);
        const angle = progress * Math.PI * 2;

        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, -Math.PI / 2, -Math.PI / 2 + angle, false);
        ctx.closePath();
        ctx.clip();

        ctx.fillStyle = bgStyle;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        drawImageFit(nextImg);

        ctx.restore();
    }
}

// 3. 馬賽克方塊轉場
class GridBlockTransition extends Transition {
    constructor(cols = 10, rows = 8) {
        super('Grid Block');
        this.cols = cols;
        this.rows = rows;
    }

    render(ctx, canvas, currentImg, nextImg, progress, drawImageFit, bgStyle) {
        drawImageFit(currentImg);

        const cellW = canvas.width / this.cols;
        const cellH = canvas.height / this.rows;
        const totalCells = this.cols * this.rows;
        const visibleCount = Math.floor(progress * totalCells);

        ctx.save();
        ctx.beginPath();

        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                const orderIndex = (r * 7 + c * 13) % totalCells;
                if (orderIndex < visibleCount) {
                    ctx.rect(c * cellW, r * cellH, cellW + 1, cellH + 1);
                }
            }
        }
        ctx.clip();

        ctx.fillStyle = bgStyle;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        drawImageFit(nextImg);

        ctx.restore();
    }
}

// 4. 竹簾/百葉窗由上至下依序淡化轉場
class BambooTransition extends Transition {
    constructor(stripsCount = 10) {
        super(`Bamboo (${stripsCount} Strips)`);
        this.N = stripsCount;
    }

    render(ctx, canvas, currentImg, nextImg, progress, drawImageFit, bgStyle) {
        ctx.fillStyle = bgStyle;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        drawImageFit(nextImg);

        const stripHeight = canvas.height / this.N;

        for (let i = 0; i < this.N; i++) {
            const startProgress = (i / this.N) * 0.7;
            const endProgress = startProgress + 0.3;

            let opacity = 1;
            if (progress >= endProgress) {
                opacity = 0;
            } else if (progress > startProgress) {
                opacity = 1 - ((progress - startProgress) / (endProgress - startProgress));
            }

            if (opacity <= 0) continue;

            ctx.save();
            ctx.beginPath();
            ctx.rect(0, i * stripHeight, canvas.width, stripHeight + 1);
            ctx.clip();

            ctx.fillStyle = bgStyle;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            drawImageFit(currentImg, opacity);
            ctx.restore();
        }
    }
}

// 5. 愛心漸漸往中心內縮轉場
class HeartShrinkTransition extends Transition {
    constructor() {
        super('Heart Shrink');
    }

    drawHeartPath(ctx, cx, cy, size) {
        ctx.beginPath();
        const topY = cy - size * 0.4;

        ctx.moveTo(cx, topY);
        ctx.bezierCurveTo(
            cx - size * 0.5, cy - size * 1.1,
            cx - size * 1.2, cy - size * 0.2,
            cx - size * 1.2, cy + size * 0.2
        );
        ctx.bezierCurveTo(
            cx - size * 1.2, cy + size * 0.6,
            cx - size * 0.5, cy + size * 0.9,
            cx, cy + size * 1.2
        );
        ctx.bezierCurveTo(
            cx + size * 0.5, cy + size * 0.9,
            cx + size * 1.2, cy + size * 0.6,
            cx + size * 1.2, cy + size * 0.2
        );
        ctx.bezierCurveTo(
            cx + size * 1.2, cy - size * 0.2,
            cx + size * 0.5, cy - size * 1.1,
            cx, topY
        );
        ctx.closePath();
    }

    render(ctx, canvas, currentImg, nextImg, progress, drawImageFit, bgStyle) {
        const cx = canvas.width / 2;
        const cy = canvas.height / 2;

        ctx.fillStyle = bgStyle;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        drawImageFit(nextImg);

        const maxRadius = Math.sqrt(cx * cx + cy * cy) * 1.3;
        const currentSize = maxRadius * (1 - progress);
        if (currentSize <= 0) return;

        ctx.save();
        this.drawHeartPath(ctx, cx, cy, currentSize);
        ctx.clip();

        ctx.fillStyle = bgStyle;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        drawImageFit(currentImg);

        ctx.strokeStyle = 'rgba(255, 182, 193, 0.8)';
        ctx.lineWidth = 4;
        ctx.shadowColor = 'rgba(255, 105, 180, 0.9)';
        ctx.shadowBlur = 15;
        ctx.stroke();

        ctx.restore();
    }
}

// 6. 水波擴散轉場
class WaterRippleTransition extends Transition {
    constructor(waveCount = 3) {
        super('Water Ripple');
        this.waveCount = waveCount;
    }

    render(ctx, canvas, currentImg, nextImg, progress, drawImageFit, bgStyle) {
        const cx = canvas.width / 2;
        const cy = canvas.height / 2;
        const maxRadius = Math.sqrt(cx * cx + cy * cy);

        drawImageFit(currentImg);
        if (progress <= 0) return;

        const mainRadius = maxRadius * progress;

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, mainRadius, 0, Math.PI * 2);
        ctx.clip();

        ctx.fillStyle = bgStyle;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        drawImageFit(nextImg);

        const waveWidth = 35;
        ctx.shadowColor = 'rgba(0, 191, 255, 0.8)';
        ctx.shadowBlur = 10;

        for (let i = 0; i < this.waveCount; i++) {
            const r = mainRadius - (i * waveWidth * 0.8);
            if (r <= 0) continue;

            const alpha = Math.max(0, (1 - progress * 0.6) * (1 - i / this.waveCount) * 0.7);
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
            ctx.lineWidth = Math.max(1, 6 - i * 1.5);
            ctx.stroke();
        }

        ctx.restore();
    }
}

// 7. 雙向錯位水流匯集轉場
class WaterFlowTransition extends Transition {
    constructor(rows = 10) {
        super(`Water Flow Convergence (${rows} Rows)`);
        this.rows = rows;
    }

    render(ctx, canvas, currentImg, nextImg, progress, drawImageFit, bgStyle) {
        drawImageFit(currentImg);

        const rowHeight = canvas.height / this.rows;
        const totalOdd = Math.ceil(this.rows / 2);
        const totalEven = Math.floor(this.rows / 2);
        const waveFronts = [];

        ctx.save();
        ctx.beginPath();

        for (let r = 0; r < this.rows; r++) {
            const isLeftToRight = (r % 2 === 0);
            const rowGroupIndex = Math.floor(r / 2);
            const groupTotal = isLeftToRight ? totalOdd : totalEven;

            const startProgress = (rowGroupIndex / groupTotal) * 0.45;
            const duration = 0.55;
            const endProgress = startProgress + duration;

            let rowP = 0;
            if (progress >= endProgress) {
                rowP = 1;
            } else if (progress > startProgress) {
                rowP = (progress - startProgress) / duration;
            }

            const easedP = Math.min(1, Math.max(0, Math.pow(rowP, 0.85)));
            const currentWidth = easedP * canvas.width;
            const y = r * rowHeight;

            if (currentWidth > 0) {
                if (isLeftToRight) {
                    ctx.rect(0, y, currentWidth, rowHeight + 0.5);
                    if (rowP > 0 && rowP < 1) {
                        waveFronts.push({ x: currentWidth, y, height: rowHeight });
                    }
                } else {
                    const x = canvas.width - currentWidth;
                    ctx.rect(x, y, currentWidth, rowHeight + 0.5);
                    if (rowP > 0 && rowP < 1) {
                        waveFronts.push({ x, y, height: rowHeight });
                    }
                }
            }
        }

        ctx.clip();
        ctx.fillStyle = bgStyle;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        drawImageFit(nextImg);
        ctx.restore();

        if (waveFronts.length > 0) {
            ctx.save();
            ctx.beginPath();
            waveFronts.forEach(wave => {
                ctx.moveTo(wave.x, wave.y);
                ctx.lineTo(wave.x, wave.y + wave.height);
            });
            ctx.strokeStyle = 'rgba(180, 230, 255, 0.85)';
            ctx.lineWidth = 3;
            ctx.shadowColor = 'rgba(0, 191, 255, 0.9)';
            ctx.shadowBlur = 10;
            ctx.stroke();
            ctx.restore();
        }
    }
}

class TransitionManager {
    constructor() {
        this.transitions = [];
        this.lastIndex = -1;
    }

    register(transition) {
        if (!(transition instanceof Transition)) {
            throw new Error("Registered item must extend Transition class.");
        }
        this.transitions.push(transition);
    }

    getRandomTransition() {
        if (this.transitions.length === 0) {
            throw new Error("No transitions registered!");
        }
        if (this.transitions.length === 1) {
            this.lastIndex = 0;
            return this.transitions[0];
        }

        let randomIndex = Math.floor(Math.random() * this.transitions.length);
        if (randomIndex === this.lastIndex) {
            randomIndex = (randomIndex + 1) % this.transitions.length;
        }
        this.lastIndex = randomIndex;
        return this.transitions[randomIndex];
    }
}

window.transitionManager = new TransitionManager();
window.transitionManager.register(new SlideTransition());
window.transitionManager.register(new RadarSweepTransition());
window.transitionManager.register(new GridBlockTransition());
window.transitionManager.register(new BambooTransition(10));
window.transitionManager.register(new HeartShrinkTransition());
window.transitionManager.register(new WaterRippleTransition());
window.transitionManager.register(new WaterFlowTransition());
