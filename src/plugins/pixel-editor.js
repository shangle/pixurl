class PixelEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.size = 64;
    this.scale = 5;
    
    this.state = {
      frames: [this.createBlankFrame()],
      currentFrameIndex: 0,
      tool: 'pencil', // pencil, eraser, fill, lasso
      brushSize: 1,
      fillTargets: [], // Array of hex strings
      pickingFillColor: false,
      onionSkin: true,
      isPlaying: false,
      fps: 8,
      history: [],
      historyPointer: -1,
      selectionPath: null,
      floatingSelection: null,
      floatingX: 0,
      floatingY: 0
    };

    this.isDrawing = false;
    this.color = '#000000';
    this.lastX = 0;
    this.lastY = 0;
    
    this.offscreen = document.createElement('canvas');
    this.offscreen.width = this.size;
    this.offscreen.height = this.size;
    this.offCtx = this.offscreen.getContext('2d', { willReadFrequently: true });
    
    // Save initial history
    this.saveState();
  }

  createBlankFrame() {
    return new ImageData(this.size, this.size);
  }

  static get observedAttributes() {
    return ['initial-value', 'features'];
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (name === 'initial-value' && newValue) {
      const img = new Image();
      img.onload = () => {
        this.offCtx.clearRect(0, 0, this.size, this.size);
        this.offCtx.drawImage(img, 0, 0, this.size, this.size);
        this.state.frames[0] = this.offCtx.getImageData(0, 0, this.size, this.size);
        this.saveState();
        this.updateDisplay();
      };
      img.src = newValue;
    }
  }

  connectedCallback() {
    this.render();
    this.setupEditor();
    this.updateUI();
  }

  render() {
    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; width: 100%; font-family: 'Inter', sans-serif; }
        .editor-container {
          display: flex;
          flex-direction: column;
          gap: 12px;
          background: #fff;
          border-radius: 12px;
        }

        /* Top Toolbar */
        .toolbar {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          background: #F5F5F7;
          padding: 8px 12px;
          border-radius: 12px;
          align-items: center;
        }

        .tool-group {
          display: flex;
          gap: 4px;
          align-items: center;
          padding-right: 8px;
          border-right: 1px solid #DDD;
        }
        .tool-group:last-child { border-right: none; padding-right: 0; }

        .btn {
          width: 32px;
          height: 32px;
          border-radius: 8px;
          border: 2px solid transparent;
          background: white;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.1rem;
          transition: all 0.1s;
          padding: 0;
        }
        .btn:hover { background: #E8E8ED; }
        .btn.active { border-color: #3A86FF; background: #EBF3FF; }
        .btn:disabled { opacity: 0.5; cursor: not-allowed; }

        /* Dynamic Tool Properties */
        .tool-props {
          background: #F5F5F7;
          padding: 8px 12px;
          border-radius: 12px;
          font-size: 0.8rem;
          min-height: 36px;
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .prop-hidden { display: none !important; }

        .slider-group { display: flex; align-items: center; gap: 8px; font-weight: bold; color: #555; }
        
        .color-list { display: flex; gap: 4px; align-items: center; }
        .color-swatch { width: 20px; height: 20px; border-radius: 4px; border: 1px solid #ccc; cursor: pointer; }
        
        .text-btn { background: #fff; border: 1px solid #ddd; padding: 4px 8px; border-radius: 6px; cursor: pointer; font-size: 0.75rem; font-weight: bold; }
        .text-btn.active { background: #3A86FF; color: white; border-color: #3A86FF; }

        /* Canvas Area */
        .canvas-wrapper {
          display: flex;
          justify-content: center;
          padding: 10px;
          background: #E5E5E5;
          border-radius: 12px;
          overflow: hidden;
        }

        canvas {
          border: 1px solid #ccc;
          image-rendering: pixelated;
          cursor: crosshair;
          background: white;
          background-image: linear-gradient(45deg, #f0f0f0 25%, transparent 25%), 
                            linear-gradient(-45deg, #f0f0f0 25%, transparent 25%), 
                            linear-gradient(45deg, transparent 75%, #f0f0f0 75%), 
                            linear-gradient(-45deg, transparent 75%, #f0f0f0 75%);
          background-size: 10px 10px;
          box-shadow: 0 4px 10px rgba(0,0,0,0.1);
        }

        /* Timeline */
        .timeline {
          display: flex;
          gap: 8px;
          padding: 8px;
          background: #F5F5F7;
          border-radius: 12px;
          overflow-x: auto;
          align-items: center;
        }
        
        .frame-thumb {
          width: 40px;
          height: 40px;
          border: 2px solid transparent;
          background: white;
          border-radius: 6px;
          cursor: pointer;
          image-rendering: pixelated;
          flex-shrink: 0;
        }
        .frame-thumb.active { border-color: #3A86FF; }

        .done-btn {
          background: #3A86FF;
          color: white;
          padding: 12px;
          border-radius: 12px;
          border: none;
          font-weight: 600;
          cursor: pointer;
          width: 100%;
          font-size: 0.9rem;
        }
        .done-btn:hover { background: #2A75EB; }
      </style>
      
      <div class="editor-container">
        <div class="toolbar">
          <div class="tool-group">
            <button class="btn" id="undo-btn" title="Undo">↩️</button>
            <button class="btn" id="redo-btn" title="Redo">↪️</button>
          </div>
          <div class="tool-group">
            <input type="color" id="color-picker" value="#000000" style="width: 32px; height: 32px; padding: 0; border: none; border-radius: 8px; cursor: pointer;" />
          </div>
          <div class="tool-group">
            <button class="btn active" data-tool="pencil" title="Pencil">✏️</button>
            <button class="btn" data-tool="eraser" title="Eraser">🧽</button>
            <button class="btn" data-tool="fill" title="Fill">🪣</button>
            <button class="btn" data-tool="lasso" title="Lasso">✂️</button>
          </div>
          <div class="tool-group">
            <button class="btn active" id="onion-btn" title="Toggle Onion Skin">🧅</button>
            <button class="btn" id="clear-btn" title="Clear Frame">🗑️</button>
          </div>
        </div>

        <div class="tool-props">
          <!-- Pencil & Eraser Props -->
          <div class="prop-group slider-group" id="prop-brush">
            <label>Size: <span id="size-val">1</span></label>
            <input type="range" id="brush-size" min="1" max="8" value="1" />
          </div>
          
          <!-- Fill Props -->
          <div class="prop-group color-list prop-hidden" id="prop-fill">
            <span style="font-weight:bold; color:#555;">Target Colors:</span>
            <div id="fill-targets" class="color-list"></div>
            <button class="text-btn" id="pick-color-btn">+ Add (Click)</button>
            <button class="text-btn" id="clear-colors-btn">Clear</button>
          </div>

          <!-- Lasso Props -->
          <div class="prop-group prop-hidden" id="prop-lasso" style="font-weight:bold; color:#555;">
            Draw shape to select, then drag to move. Click outside to apply.
          </div>
        </div>

        <div class="canvas-wrapper">
          <canvas id="canvas" width="320" height="320"></canvas>
        </div>

        <div class="timeline">
          <button class="btn" id="play-btn" title="Play/Pause">▶️</button>
          <div id="frames-list" class="color-list" style="flex:1; overflow-x:auto;"></div>
          <button class="btn" id="add-frame-btn" title="Add Frame">➕</button>
          <button class="btn" id="dup-frame-btn" title="Duplicate Frame">📄</button>
          <button class="btn" id="del-frame-btn" title="Delete Frame">❌</button>
        </div>

        <button class="done-btn" id="save-btn">Save & Export ✨</button>
      </div>
    `;
  }

  setupEditor() {
    this.canvas = this.shadowRoot.querySelector('#canvas');
    this.ctx = this.canvas.getContext('2d');

    // UI Bindings
    this.shadowRoot.querySelectorAll('[data-tool]').forEach(btn => {
      btn.onclick = () => this.setTool(btn.dataset.tool);
    });

    this.shadowRoot.querySelector('#brush-size').oninput = (e) => {
      this.state.brushSize = parseInt(e.target.value);
      this.shadowRoot.querySelector('#size-val').textContent = e.target.value;
    };

    this.shadowRoot.querySelector('#color-picker').oninput = (e) => this.color = e.target.value;
    
    this.shadowRoot.querySelector('#undo-btn').onclick = () => this.undo();
    this.shadowRoot.querySelector('#redo-btn').onclick = () => this.redo();
    this.shadowRoot.querySelector('#clear-btn').onclick = () => {
      this.state.frames[this.state.currentFrameIndex] = this.createBlankFrame();
      this.saveState();
      this.updateDisplay();
    };

    this.shadowRoot.querySelector('#onion-btn').onclick = (e) => {
      this.state.onionSkin = !this.state.onionSkin;
      e.target.classList.toggle('active', this.state.onionSkin);
      this.updateDisplay();
    };

    this.shadowRoot.querySelector('#pick-color-btn').onclick = (e) => {
      this.state.pickingFillColor = !this.state.pickingFillColor;
      e.target.classList.toggle('active', this.state.pickingFillColor);
    };

    this.shadowRoot.querySelector('#clear-colors-btn').onclick = () => {
      this.state.fillTargets = [];
      this.updateFillTargetsUI();
    };

    // Timeline bindings
    this.shadowRoot.querySelector('#add-frame-btn').onclick = () => {
      this.state.frames.push(this.createBlankFrame());
      this.state.currentFrameIndex = this.state.frames.length - 1;
      this.saveState();
      this.updateUI();
    };

    this.shadowRoot.querySelector('#dup-frame-btn').onclick = () => {
      const current = this.state.frames[this.state.currentFrameIndex];
      const dup = new ImageData(new Uint8ClampedArray(current.data), this.size, this.size);
      this.state.frames.splice(this.state.currentFrameIndex + 1, 0, dup);
      this.state.currentFrameIndex++;
      this.saveState();
      this.updateUI();
    };

    this.shadowRoot.querySelector('#del-frame-btn').onclick = () => {
      if (this.state.frames.length > 1) {
        this.state.frames.splice(this.state.currentFrameIndex, 1);
        if (this.state.currentFrameIndex >= this.state.frames.length) {
          this.state.currentFrameIndex = this.state.frames.length - 1;
        }
        this.saveState();
        this.updateUI();
      }
    };

    this.shadowRoot.querySelector('#play-btn').onclick = () => {
      this.state.isPlaying = !this.state.isPlaying;
      this.shadowRoot.querySelector('#play-btn').textContent = this.state.isPlaying ? '⏸️' : '▶️';
      if (this.state.isPlaying) this.playAnimation();
    };

    this.shadowRoot.querySelector('#save-btn').onclick = () => this.exportSpriteSheet();

    // Canvas Events
    this.canvas.onmousedown = (e) => this.onMouseDown(e);
    this.canvas.onmousemove = (e) => this.onMouseMove(e);
    window.addEventListener('mouseup', () => this.onMouseUp());
  }

  setTool(tool) {
    if (this.state.floatingSelection && tool !== 'lasso') {
      this.applyFloatingSelection();
    }
    
    this.state.tool = tool;
    this.state.pickingFillColor = false;
    this.shadowRoot.querySelector('#pick-color-btn').classList.remove('active');
    
    this.shadowRoot.querySelectorAll('[data-tool]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tool === tool);
    });

    const props = this.shadowRoot.querySelectorAll('.prop-group');
    props.forEach(p => p.classList.add('prop-hidden'));

    if (tool === 'pencil' || tool === 'eraser') {
      this.shadowRoot.querySelector('#prop-brush').classList.remove('prop-hidden');
    } else if (tool === 'fill') {
      this.shadowRoot.querySelector('#prop-fill').classList.remove('prop-hidden');
    } else if (tool === 'lasso') {
      this.shadowRoot.querySelector('#prop-lasso').classList.remove('prop-hidden');
    }
  }

  getCoords(e) {
    const rect = this.canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) / (rect.width / this.size));
    const y = Math.floor((e.clientY - rect.top) / (rect.height / this.size));
    return { x, y };
  }

  onMouseDown(e) {
    if (this.state.isPlaying) return;
    const { x, y } = this.getCoords(e);
    this.isDrawing = true;
    this.lastX = x;
    this.lastY = y;

    // Load current frame to offscreen
    this.offCtx.putImageData(this.state.frames[this.state.currentFrameIndex], 0, 0);

    if (this.state.tool === 'fill') {
      if (this.state.pickingFillColor) {
        this.pickFillColor(x, y);
      } else {
        this.floodFill(x, y);
        this.state.frames[this.state.currentFrameIndex] = this.offCtx.getImageData(0, 0, this.size, this.size);
      }
    } else if (this.state.tool === 'lasso') {
      if (this.state.floatingSelection) {
        // Check if clicking inside floating selection
        if (x >= this.state.floatingX && x < this.state.floatingX + this.size &&
            y >= this.state.floatingY && y < this.state.floatingY + this.size) {
            // Is it a non-transparent pixel in floating?
            const fx = x - this.state.floatingX;
            const fy = y - this.state.floatingY;
            const idx = (fy * this.size + fx) * 4;
            if (this.state.floatingSelection.data[idx+3] > 0) {
                this.isDraggingLasso = true;
                this.dragOffsetX = x - this.state.floatingX;
                this.dragOffsetY = y - this.state.floatingY;
                return;
            }
        }
        // Clicked outside, apply selection
        this.applyFloatingSelection();
        this.isDrawing = false; // Cancel draw
      } else {
        this.state.selectionPath = [{x, y}];
      }
    } else {
      this.drawPencil(x, y, x, y);
    }
    this.updateDisplay();
  }

  onMouseMove(e) {
    if (!this.isDrawing) return;
    const { x, y } = this.getCoords(e);

    if (this.state.tool === 'pencil' || this.state.tool === 'eraser') {
      this.drawPencil(this.lastX, this.lastY, x, y);
    } else if (this.state.tool === 'lasso') {
      if (this.isDraggingLasso) {
        this.state.floatingX = x - this.dragOffsetX;
        this.state.floatingY = y - this.dragOffsetY;
      } else if (this.state.selectionPath) {
        this.state.selectionPath.push({x, y});
      }
    }

    this.lastX = x;
    this.lastY = y;
    this.updateDisplay();
  }

  onMouseUp() {
    if (!this.isDrawing) return;
    this.isDrawing = false;

    if (this.state.tool === 'pencil' || this.state.tool === 'eraser') {
      this.state.frames[this.state.currentFrameIndex] = this.offCtx.getImageData(0, 0, this.size, this.size);
      this.saveState();
    } else if (this.state.tool === 'fill' && !this.state.pickingFillColor) {
      this.saveState();
    } else if (this.state.tool === 'lasso' && this.state.selectionPath) {
      this.extractLassoSelection();
    } else if (this.state.tool === 'lasso' && this.isDraggingLasso) {
      this.isDraggingLasso = false;
      // Don't save state yet, wait for apply
    }
  }

  drawPencil(x0, y0, x1, y1) {
    this.offCtx.imageSmoothingEnabled = false;
    if (this.state.tool === 'pencil') {
      this.offCtx.globalCompositeOperation = 'source-over';
      this.offCtx.fillStyle = this.color;
      this.offCtx.strokeStyle = this.color;
    } else {
      this.offCtx.globalCompositeOperation = 'destination-out';
      this.offCtx.fillStyle = 'rgba(0,0,0,1)';
      this.offCtx.strokeStyle = 'rgba(0,0,0,1)';
    }
    
    this.offCtx.lineWidth = this.state.brushSize;
    this.offCtx.lineCap = 'square';
    
    if (x0 === x1 && y0 === y1) {
      this.offCtx.fillRect(x0 - Math.floor(this.state.brushSize/2), y0 - Math.floor(this.state.brushSize/2), this.state.brushSize, this.state.brushSize);
    } else {
      this.offCtx.beginPath();
      this.offCtx.moveTo(x0, y0);
      this.offCtx.lineTo(x1, y1);
      this.offCtx.stroke();
    }
  }

  extractLassoSelection() {
    if (!this.state.selectionPath || this.state.selectionPath.length < 3) {
      this.state.selectionPath = null;
      this.updateDisplay();
      return;
    }

    // Create a mask canvas
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = this.size; maskCanvas.height = this.size;
    const mCtx = maskCanvas.getContext('2d');
    
    mCtx.beginPath();
    mCtx.moveTo(this.state.selectionPath[0].x, this.state.selectionPath[0].y);
    for (let i = 1; i < this.state.selectionPath.length; i++) {
      mCtx.lineTo(this.state.selectionPath[i].x, this.state.selectionPath[i].y);
    }
    mCtx.closePath();
    mCtx.fill();

    // Get current frame
    const frameData = this.state.frames[this.state.currentFrameIndex];
    const extracted = new ImageData(this.size, this.size);
    const maskData = mCtx.getImageData(0,0,this.size,this.size).data;

    let hasPixels = false;
    for (let i = 0; i < maskData.length; i += 4) {
      if (maskData[i+3] > 0 && frameData.data[i+3] > 0) {
        extracted.data[i] = frameData.data[i];
        extracted.data[i+1] = frameData.data[i+1];
        extracted.data[i+2] = frameData.data[i+2];
        extracted.data[i+3] = frameData.data[i+3];
        
        // Remove from original frame
        frameData.data[i+3] = 0;
        hasPixels = true;
      }
    }

    this.state.selectionPath = null;
    
    if (hasPixels) {
      this.state.floatingSelection = extracted;
      this.state.floatingX = 0;
      this.state.floatingY = 0;
      this.state.frames[this.state.currentFrameIndex] = frameData; // Update with hole
    }
    this.updateDisplay();
  }

  applyFloatingSelection() {
    if (!this.state.floatingSelection) return;
    
    this.offCtx.putImageData(this.state.frames[this.state.currentFrameIndex], 0, 0);
    
    const floatCanvas = document.createElement('canvas');
    floatCanvas.width = this.size; floatCanvas.height = this.size;
    floatCanvas.getContext('2d').putImageData(this.state.floatingSelection, 0, 0);
    
    this.offCtx.globalCompositeOperation = 'source-over';
    this.offCtx.drawImage(floatCanvas, this.state.floatingX, this.state.floatingY);
    
    this.state.frames[this.state.currentFrameIndex] = this.offCtx.getImageData(0,0,this.size,this.size);
    this.state.floatingSelection = null;
    this.saveState();
    this.updateDisplay();
  }

  pickFillColor(x, y) {
    const data = this.state.frames[this.state.currentFrameIndex].data;
    const i = (y * this.size + x) * 4;
    if (data[i+3] === 0) return; // Ignore transparent
    
    const hex = "#" + (1 << 24 | data[i] << 16 | data[i+1] << 8 | data[i+2]).toString(16).slice(1);
    if (!this.state.fillTargets.includes(hex)) {
      this.state.fillTargets.push(hex);
      this.updateFillTargetsUI();
    }
  }

  updateFillTargetsUI() {
    const container = this.shadowRoot.querySelector('#fill-targets');
    container.innerHTML = '';
    this.state.fillTargets.forEach(hex => {
      const div = document.createElement('div');
      div.className = 'color-swatch';
      div.style.background = hex;
      div.onclick = () => {
        this.state.fillTargets = this.state.fillTargets.filter(h => h !== hex);
        this.updateFillTargetsUI();
      };
      container.appendChild(div);
    });
  }

  floodFill(startX, startY) {
    const imageData = this.offCtx.getImageData(0, 0, this.size, this.size);
    const data = imageData.data;
    
    const getPixel = (x, y) => {
      const i = (y * this.size + x) * 4;
      return [data[i], data[i+1], data[i+2], data[i+3]];
    };

    const targetColor = getPixel(startX, startY);
    const fillRgb = this.hexToRgb(this.color);
    const fillColorArr = [fillRgb.r, fillRgb.g, fillRgb.b, 255];
    
    // Check if we are using specific target colors
    const targetSet = this.state.fillTargets.map(h => this.hexToRgb(h));
    
    const isMatch = (c) => {
      if (targetSet.length > 0) {
        if (c[3] === 0) return false;
        return targetSet.some(t => Math.abs(t.r - c[0]) < 5 && Math.abs(t.g - c[1]) < 5 && Math.abs(t.b - c[2]) < 5);
      } else {
        return c[0] === targetColor[0] && c[1] === targetColor[1] && c[2] === targetColor[2] && c[3] === targetColor[3];
      }
    };

    if (isMatch(fillColorArr)) return; // Already filled

    const queue = [[startX, startY]];
    const visited = new Set();

    while (queue.length > 0) {
      const [x, y] = queue.shift();
      const key = `${x},${y}`;
      if (x < 0 || x >= this.size || y < 0 || y >= this.size || visited.has(key)) continue;
      
      if (isMatch(getPixel(x, y))) {
        const i = (y * this.size + x) * 4;
        data[i] = fillColorArr[0]; data[i+1] = fillColorArr[1]; data[i+2] = fillColorArr[2]; data[i+3] = 255;
        visited.add(key);
        queue.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
      }
    }
    this.offCtx.putImageData(imageData, 0, 0);
  }

  hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? { r: parseInt(result[1], 16), g: parseInt(result[2], 16), b: parseInt(result[3], 16) } : {r:0,g:0,b:0};
  }

  saveState() {
    // Clone frames
    const clonedFrames = this.state.frames.map(f => new ImageData(new Uint8ClampedArray(f.data), this.size, this.size));
    
    this.state.historyPointer++;
    this.state.history.length = this.state.historyPointer; // Truncate forward history
    this.state.history.push({
      frames: clonedFrames,
      currentFrameIndex: this.state.currentFrameIndex
    });
    
    // Keep history reasonable
    if (this.state.history.length > 30) {
      this.state.history.shift();
      this.state.historyPointer--;
    }
    this.updateUI();
  }

  undo() {
    if (this.state.historyPointer > 0) {
      this.state.historyPointer--;
      this.restoreState();
    }
  }

  redo() {
    if (this.state.historyPointer < this.state.history.length - 1) {
      this.state.historyPointer++;
      this.restoreState();
    }
  }

  restoreState() {
    const s = this.state.history[this.state.historyPointer];
    this.state.frames = s.frames.map(f => new ImageData(new Uint8ClampedArray(f.data), this.size, this.size));
    this.state.currentFrameIndex = s.currentFrameIndex;
    this.state.floatingSelection = null;
    this.state.selectionPath = null;
    this.updateUI();
    this.updateDisplay();
  }

  updateDisplay() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.imageSmoothingEnabled = false;

    // Draw Onion Skin
    if (this.state.onionSkin && this.state.currentFrameIndex > 0 && !this.state.isPlaying) {
      const prev = this.state.frames[this.state.currentFrameIndex - 1];
      const oc = document.createElement('canvas');
      oc.width = this.size; oc.height = this.size;
      oc.getContext('2d').putImageData(prev, 0, 0);
      this.ctx.globalAlpha = 0.3;
      this.ctx.drawImage(oc, 0, 0, this.canvas.width, this.canvas.height);
      this.ctx.globalAlpha = 1.0;
    }

    // Draw Current Frame
    const current = this.state.frames[this.state.currentFrameIndex];
    if (current) {
        const oc = document.createElement('canvas');
        oc.width = this.size; oc.height = this.size;
        oc.getContext('2d').putImageData(current, 0, 0);
        this.ctx.drawImage(oc, 0, 0, this.canvas.width, this.canvas.height);
    }

    // Draw Offscreen (active drawing)
    if (this.isDrawing && (this.state.tool === 'pencil' || this.state.tool === 'eraser' || this.state.tool === 'fill')) {
       this.ctx.drawImage(this.offscreen, 0, 0, this.canvas.width, this.canvas.height);
    }

    // Draw Floating Selection
    if (this.state.floatingSelection) {
       const fc = document.createElement('canvas');
       fc.width = this.size; fc.height = this.size;
       fc.getContext('2d').putImageData(this.state.floatingSelection, 0, 0);
       
       const drawX = this.state.floatingX * (this.canvas.width / this.size);
       const drawY = this.state.floatingY * (this.canvas.height / this.size);
       
       this.ctx.globalAlpha = 0.8; // slightly transparent while floating
       this.ctx.drawImage(fc, drawX, drawY, this.canvas.width, this.canvas.height);
       this.ctx.globalAlpha = 1.0;
       
       // Draw bounding box
       this.ctx.strokeStyle = '#3A86FF';
       this.ctx.lineWidth = 2;
       this.ctx.setLineDash([4, 4]);
       this.ctx.strokeRect(drawX, drawY, this.canvas.width, this.canvas.height);
       this.ctx.setLineDash([]);
    }

    // Draw selection path
    if (this.state.selectionPath && this.state.selectionPath.length > 0) {
      this.ctx.strokeStyle = '#FF006E';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      const s = this.canvas.width / this.size;
      this.ctx.moveTo(this.state.selectionPath[0].x * s, this.state.selectionPath[0].y * s);
      for(let i=1; i<this.state.selectionPath.length; i++) {
        this.ctx.lineTo(this.state.selectionPath[i].x * s, this.state.selectionPath[i].y * s);
      }
      this.ctx.stroke();
    }
  }

  updateUI() {
    const undoBtn = this.shadowRoot.querySelector('#undo-btn');
    const redoBtn = this.shadowRoot.querySelector('#redo-btn');
    const delBtn = this.shadowRoot.querySelector('#del-frame-btn');
    const framesList = this.shadowRoot.querySelector('#frames-list');

    if (undoBtn) undoBtn.disabled = this.state.historyPointer <= 0;
    if (redoBtn) redoBtn.disabled = this.state.historyPointer >= this.state.history.length - 1;
    if (delBtn) delBtn.disabled = this.state.frames.length <= 1;

    if (!framesList) return;

    framesList.innerHTML = '';
    this.state.frames.forEach((f, i) => {
      const oc = document.createElement('canvas');
      oc.width = this.size; oc.height = this.size;
      oc.className = 'frame-thumb';
      if (i === this.state.currentFrameIndex) oc.classList.add('active');
      oc.getContext('2d').putImageData(f, 0, 0);
      oc.onclick = () => {
        this.applyFloatingSelection();
        this.state.currentFrameIndex = i;
        this.updateUI();
        this.updateDisplay();
      };
      framesList.appendChild(oc);
    });
  }

  playAnimation() {
    if (!this.state.isPlaying) return;
    this.state.currentFrameIndex = (this.state.currentFrameIndex + 1) % this.state.frames.length;
    this.updateUI();
    this.updateDisplay();
    setTimeout(() => this.playAnimation(), 1000 / this.state.fps);
  }

  exportSpriteSheet() {
    this.applyFloatingSelection();
    const sheet = document.createElement('canvas');
    sheet.width = this.size * this.state.frames.length;
    sheet.height = this.size;
    const sCtx = sheet.getContext('2d');
    
    this.state.frames.forEach((f, i) => {
      const tc = document.createElement('canvas');
      tc.width = this.size; tc.height = this.size;
      tc.getContext('2d').putImageData(f, 0, 0);
      sCtx.drawImage(tc, i * this.size, 0);
    });

    const dataUrl = sheet.toDataURL('image/png');
    this.dispatchEvent(new CustomEvent('image-processed', {
      detail: { dataUrl },
      bubbles: true,
      composed: true
    }));
  }
}

customElements.define('pixel-editor', PixelEditor);
