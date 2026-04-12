// layup-drawer.js
'use strict';

function LayupDrawer() {
    this.canvas = null;
    this.images = {
        parallel: null,
        perpendicular: null
    };
    this.bendingData = null;
}

LayupDrawer.prototype = {
    init: function (canvas) {
        this.canvas = canvas;
        canvas.width = 800;
        canvas.height = 700;
        canvas.style.width = '800px';
        canvas.style.height = '700px';
    },

    loadImages: function(parallelGrainUrl, perpendicularGrainUrl, callback) {
        const self = this;
        let loadedCount = 0;
        
        const parallelImg = new Image();
        parallelImg.onload = function() {
            self.images.parallel = parallelImg;
            loadedCount++;
            if (loadedCount === 2 && callback) callback();
        };
        parallelImg.onerror = function() {
            console.warn('Failed to load parallel grain image:', parallelGrainUrl);
            loadedCount++;
            if (loadedCount === 2 && callback) callback();
        };
        parallelImg.src = parallelGrainUrl;
        
        const perpImg = new Image();
        perpImg.onload = function() {
            self.images.perpendicular = perpImg;
            loadedCount++;
            if (loadedCount === 2 && callback) callback();
        };
        perpImg.onerror = function() {
            console.warn('Failed to load perpendicular grain image:', perpendicularGrainUrl);
            loadedCount++;
            if (loadedCount === 2 && callback) callback();
        };
        perpImg.src = perpendicularGrainUrl;
    },

    loadBendingData: function(data) {
        this.bendingData = data;
    },

    drawBendingDiagram: function(ctx, width, height, leftMargin, rightMargin, bottomOffset) {
        if (!this.bendingData) return;
        
        const data = this.bendingData;
        const diagramTop = height - bottomOffset;
        const diagramHeight = 140;
        const diagramBottom = diagramTop + diagramHeight;
        const rectWidth = width - leftMargin - rightMargin;
        
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(leftMargin, diagramTop, rectWidth, diagramHeight);
        ctx.strokeStyle = '#999';
        ctx.lineWidth = 1;
        ctx.strokeRect(leftMargin, diagramTop, rectWidth, diagramHeight);
        
        ctx.font = 'bold 13px Arial';
        ctx.fillStyle = '#333';
        ctx.textAlign = 'center';
        ctx.fillText('Bending Moment (kNm)', leftMargin + rectWidth / 2, diagramTop - 8);
        
        let maxMoment = 0;
        for (let i = 0; i < data.moments.length; i++) {
            if (data.moments[i] > maxMoment) maxMoment = data.moments[i];
        }
        if (maxMoment === 0) maxMoment = 4.0;
        
        const scaleY = diagramHeight / maxMoment;
        
        ctx.beginPath();
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 1.5;
        ctx.moveTo(leftMargin, diagramBottom);
        ctx.lineTo(leftMargin + rectWidth, diagramBottom);
        ctx.moveTo(leftMargin, diagramTop);
        ctx.lineTo(leftMargin, diagramBottom);
        ctx.stroke();
        
        const spanWidth = rectWidth / (data.spans.length - 1);
        ctx.beginPath();
        ctx.strokeStyle = '#e74c3c';
        ctx.lineWidth = 2.5;
        
        for (let i = 0; i < data.spans.length; i++) {
            const x = leftMargin + i * spanWidth;
            const y = diagramBottom - data.moments[i] * scaleY;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(leftMargin, diagramBottom);
        for (let i = 0; i < data.spans.length; i++) {
            const x = leftMargin + i * spanWidth;
            const y = diagramBottom - data.moments[i] * scaleY;
            ctx.lineTo(x, y);
        }
        ctx.lineTo(leftMargin + rectWidth, diagramBottom);
        ctx.fillStyle = 'rgba(231, 76, 60, 0.15)';
        ctx.fill();
        
        ctx.fillStyle = '#e74c3c';
        for (let i = 0; i < data.spans.length; i++) {
            const x = leftMargin + i * spanWidth;
            const y = diagramBottom - data.moments[i] * scaleY;
            ctx.beginPath();
            ctx.arc(x, y, 3, 0, 2 * Math.PI);
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(x, y, 1.5, 0, 2 * Math.PI);
            ctx.fill();
            ctx.fillStyle = '#e74c3c';
        }
        
        ctx.font = '10px Arial';
        ctx.fillStyle = '#555';
        ctx.textAlign = 'center';
        for (let i = 0; i < data.spans.length; i++) {
            const x = leftMargin + i * spanWidth;
            ctx.fillText(data.spans[i] + 'm', x, diagramBottom + 15);
        }
        
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        for (let i = 0; i <= maxMoment; i++) {
            const moment = i;
            const y = diagramBottom - moment * scaleY;
            if (y >= diagramTop && y <= diagramBottom) {
                ctx.fillText(moment.toFixed(1), leftMargin - 8, y);
                ctx.beginPath();
                ctx.strokeStyle = '#ddd';
                ctx.lineWidth = 0.5;
                ctx.setLineDash([4, 4]);
                ctx.moveTo(leftMargin, y);
                ctx.lineTo(leftMargin + rectWidth, y);
                ctx.stroke();
                ctx.setLineDash([]);
            }
        }
        
        ctx.save();
        ctx.translate(leftMargin - 28, diagramTop + diagramHeight / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.font = '10px Arial';
        ctx.fillStyle = '#555';
        ctx.textAlign = 'center';
        ctx.fillText('Moment (kNm)', 0, 0);
        ctx.restore();
        
        ctx.fillStyle = '#555';
        ctx.textAlign = 'center';
        ctx.fillText('Span (m)', leftMargin + rectWidth / 2, diagramBottom + 38);
    },

    drawLayup: function (layup, length) {
        if (!this.canvas) {
            console.error('Canvas not initialized. Call init() first.');
            return;
        }

        const ctx = this.canvas.getContext('2d');
        const width = this.canvas.width;
        const height = this.canvas.height;

        ctx.clearRect(0, 0, width, height);
        
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);

        let layers = [];
        if (Array.isArray(layup.layers)) {
            layers = layup.layers;
        } else {
            for (let key in layup) {
                if (layup.hasOwnProperty(key) && layup[key].thickness) {
                    layers.push({
                        thickness: layup[key].thickness,
                        material: layup[key].grade || layup[key].material,
                        orientation: layup[key].angle !== undefined ? layup[key].angle + '°' : '0°',
                        label: layup[key].label || key
                    });
                }
            }
        }

        let totalThickness = 0;
        for (let i = 0; i < layers.length; i++) {
            totalThickness += layers[i].thickness;
        }

        const leftMargin = 170;
        const rightMargin = 50;
        const topMargin = 70;
        const bottomMargin = 200;

        const rectWidth = width - leftMargin - rightMargin;
        const rectHeight = height - topMargin - bottomMargin;

        const scaleY = rectHeight / totalThickness;

        ctx.fillStyle = '#f5f5f0';
        ctx.fillRect(leftMargin, topMargin, rectWidth, rectHeight);
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;
        ctx.strokeRect(leftMargin, topMargin, rectWidth, rectHeight);

        let currentY = topMargin;
        
        for (let i = 0; i < layers.length; i++) {
            const layer = layers[i];
            const layerHeight = layer.thickness * scaleY;
            
            let grainImage = null;
            let angle = 0;
            
            if (layer.orientation) {
                const angleMatch = layer.orientation.match(/(\d+)/);
                if (angleMatch) {
                    angle = parseInt(angleMatch[0]);
                }
            }
            
            // Normalize angle to 0-360 range
            angle = angle % 360;
            if (angle < 0) angle += 360;
            
            // Choose image based on angle
            if (angle === 0 || angle === 360) {
                grainImage = this.images.parallel;
            } else if (angle === 90 || angle === 270) {
                grainImage = this.images.perpendicular;
            } else if (angle > 0 && angle < 90) {
                grainImage = this.images.parallel;
            } else if (angle > 90 && angle < 180) {
                grainImage = this.images.perpendicular;
            } else if (angle > 180 && angle < 270) {
                grainImage = this.images.parallel;
            } else {
                grainImage = this.images.perpendicular;
            }
            
            if (grainImage && grainImage.complete && grainImage.naturalWidth > 0) {
                const pattern = ctx.createPattern(grainImage, 'repeat');
                if (pattern) {
                    ctx.fillStyle = pattern;
                    ctx.fillRect(leftMargin, currentY, rectWidth, layerHeight);
                } else {
                    ctx.fillStyle = (i % 2 === 0) ? '#e0d8c8' : '#d0c8b8';
                    ctx.fillRect(leftMargin, currentY, rectWidth, layerHeight);
                }
            } else {
                ctx.fillStyle = (i % 2 === 0) ? '#e0d8c8' : '#d0c8b8';
                ctx.fillRect(leftMargin, currentY, rectWidth, layerHeight);
            }
            
            ctx.strokeStyle = '#888';
            ctx.lineWidth = 1;
            ctx.strokeRect(leftMargin, currentY, rectWidth, layerHeight);
            
            // Orientation label (right side)
            ctx.font = 'bold 13px Arial';
            ctx.fillStyle = '#2c3e50';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText(layer.orientation || '0°', leftMargin + rectWidth - 12, currentY + layerHeight / 2);
            
            // Material label (center)
            ctx.font = '12px Arial';
            ctx.fillStyle = '#444';
            ctx.textAlign = 'center';
            ctx.fillText(layer.material, leftMargin + rectWidth / 2, currentY + layerHeight / 2);
            
            // Thickness label (left side inside layer)
            ctx.font = '11px Arial';
            ctx.fillStyle = '#666';
            ctx.textAlign = 'left';
            ctx.fillText(layer.thickness + 'mm', leftMargin + 8, currentY + layerHeight / 2);
            
            currentY += layerHeight;
        }

        // Thickness scale on left side
        ctx.font = '10px Arial';
        ctx.fillStyle = '#555';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        
        let cumulativeThickness = 0;
        for (let i = 0; i < layers.length; i++) {
            cumulativeThickness += layers[i].thickness;
            const yPos = topMargin + cumulativeThickness * scaleY;
            if (yPos >= topMargin && yPos <= topMargin + rectHeight) {
                ctx.fillText(cumulativeThickness + 'mm', leftMargin - 12, yPos);
            }
        }
        
        ctx.fillText('0mm', leftMargin - 12, topMargin);
        ctx.fillText(totalThickness + 'mm', leftMargin - 12, topMargin + rectHeight);

        // Title
        ctx.font = 'bold 16px Arial';
        ctx.fillStyle = '#222';
        ctx.textAlign = 'center';
        ctx.fillText('Slab Thickness (mm)', leftMargin + rectWidth / 2, topMargin - 22);

        // Primary Direction indicator
        ctx.font = 'bold 12px Arial';
        ctx.fillStyle = '#2c3e50';
        ctx.textAlign = 'right';
        ctx.fillText('Primary Direction', leftMargin + rectWidth - 10, topMargin - 40);
        
        const arrowX = leftMargin + rectWidth - 10;
        const arrowY = topMargin - 53;
        ctx.beginPath();
        ctx.moveTo(arrowX - 22, arrowY);
        ctx.lineTo(arrowX, arrowY);
        ctx.lineTo(arrowX - 6, arrowY - 5);
        ctx.moveTo(arrowX, arrowY);
        ctx.lineTo(arrowX - 6, arrowY + 5);
        ctx.strokeStyle = '#2c3e50';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Layer labels (t1, t2, etc.)
        ctx.font = 'bold 13px Arial';
        ctx.fillStyle = '#333';
        ctx.textAlign = 'right';
        
        cumulativeThickness = 0;
        for (let i = 0; i < layers.length; i++) {
            const layer = layers[i];
            const halfThickness = layer.thickness / 2;
            const centerY = topMargin + (cumulativeThickness + halfThickness) * scaleY;
            cumulativeThickness += layer.thickness;
            ctx.fillStyle = '#2c3e50';
            ctx.fillText((layer.label || 't' + (i + 1)) + ':', leftMargin - 42, centerY);
        }
        
        // Horizontal grid lines
        ctx.beginPath();
        ctx.strokeStyle = '#bbb';
        ctx.lineWidth = 0.5;
        ctx.setLineDash([6, 6]);
        cumulativeThickness = 0;
        for (let i = 0; i < layers.length; i++) {
            cumulativeThickness += layers[i].thickness;
            const yPos = topMargin + cumulativeThickness * scaleY;
            ctx.moveTo(leftMargin, yPos);
            ctx.lineTo(leftMargin + rectWidth, yPos);
            ctx.stroke();
        }
        ctx.setLineDash([]);
        
        // Tick marks
        cumulativeThickness = 0;
        for (let i = 0; i < layers.length; i++) {
            cumulativeThickness += layers[i].thickness;
            const yPos = topMargin + cumulativeThickness * scaleY;
            ctx.beginPath();
            ctx.moveTo(leftMargin - 6, yPos);
            ctx.lineTo(leftMargin, yPos);
            ctx.stroke();
        }
        
        this.drawLegend(ctx, width - 130, topMargin + 8);
        this.drawBendingDiagram(ctx, width, height, leftMargin, rightMargin, 165);
    },
    
    drawLegend: function(ctx, x, y) {
        ctx.font = '10px Arial';
        ctx.fillStyle = '#333';
        ctx.textAlign = 'left';
        ctx.fillText('Grain Direction:', x, y);
        
        // Parallel grain (0°)
        if (this.images.parallel && this.images.parallel.complete) {
            const pattern = ctx.createPattern(this.images.parallel, 'repeat');
            if (pattern) {
                ctx.fillStyle = pattern;
                ctx.fillRect(x, y + 5, 22, 14);
            } else {
                ctx.fillStyle = '#e0d8c8';
                ctx.fillRect(x, y + 5, 22, 14);
            }
        } else {
            ctx.fillStyle = '#e0d8c8';
            ctx.fillRect(x, y + 5, 22, 14);
        }
        ctx.strokeRect(x, y + 5, 22, 14);
        ctx.fillStyle = '#333';
        ctx.fillText('0° (Parallel)', x + 28, y + 16);
        
        // Perpendicular grain (90°)
        if (this.images.perpendicular && this.images.perpendicular.complete) {
            const pattern = ctx.createPattern(this.images.perpendicular, 'repeat');
            if (pattern) {
                ctx.fillStyle = pattern;
                ctx.fillRect(x, y + 25, 22, 14);
            } else {
                ctx.fillStyle = '#d0c8b8';
                ctx.fillRect(x, y + 25, 22, 14);
            }
        } else {
            ctx.fillStyle = '#d0c8b8';
            ctx.fillRect(x, y + 25, 22, 14);
        }
        ctx.strokeRect(x, y + 25, 22, 14);
        ctx.fillStyle = '#333';
        ctx.fillText('90° (Perpendicular)', x + 28, y + 36);
    },

    createLayup: function(layers) {
        return { layers: layers };
    },
    
    exportAsPNG: function(filename) {
        if (!this.canvas) {
            console.error('Canvas not initialized');
            return;
        }
        
        try {
            const link = document.createElement('a');
            link.download = filename || 'layup-diagram.png';
            link.href = this.canvas.toDataURL('image/png');
            link.click();
        } catch(e) {
            console.error('Failed to export PNG:', e);
        }
    }
};

// Auto-run when DOM is ready
window.addEventListener('DOMContentLoaded', function() {
    let canvas = document.getElementById('playground');
    if (!canvas) {
        canvas = document.createElement('canvas');
        canvas.id = 'playground';
        document.body.appendChild(canvas);
        canvas.style.border = '1px solid #ccc';
        canvas.style.margin = '20px';
        canvas.style.boxShadow = '2px 2px 8px rgba(0,0,0,0.1)';
    }
    
    const drawer = new LayupDrawer();
    drawer.init(canvas);
    
    // CLT Layup data matching expected-result.png
    const cltLayup = {
        t1: { label: 't1', thickness: 42.5, angle: 0, grade: 'MGP10', material: 'MGP10' },
        t2: { label: 't2', thickness: 45, angle: 30, grade: 'MGP6', material: 'MGP6' },
        t3: { label: 't3', thickness: 45, angle: 60, grade: 'MGP6', material: 'MGP6' },
        t4: { label: 't4', thickness: 45, angle: 90, grade: 'MGP6', material: 'MGP6' },
        t5: { label: 't5', thickness: 42.5, angle: 120, grade: 'MGP10', material: 'MGP10' }
    };
    
    // Bending moment data from image.png
    drawer.loadBendingData({
        spans: [0, 2, 4, 6, 8, 10, 12, 14, 16],
        moments: [0, 2.5, 3.8, 4.0, 3.5, 2.8, 1.9, 0.8, 0]
    });
    
    // Load images from the uploaded files
    drawer.loadImages(
        'paralel-grain-0.jpg',
        'perpendicular-grain-90.jpg',
        function() {
            drawer.drawLayup(cltLayup, 500);
        }
    );
    
    // Fallback if images don't load
    setTimeout(function() {
        if ((!drawer.images.parallel || !drawer.images.parallel.complete) && 
            (!drawer.images.perpendicular || !drawer.images.perpendicular.complete)) {
            console.warn('Grain images not loaded, drawing with pattern colors');
            drawer.drawLayup(cltLayup, 500);
        }
    }, 3000);
});