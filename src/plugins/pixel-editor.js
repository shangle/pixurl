class PixelEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.size = 64;
    this.canvasScale = 5; // Display scale
    this.isDrawing = false;
    this.color = '#000000';
    this.tool = 'pencil';
    this.brushSize = 1;
    this.sensitivity = 20;
    
    // Create offscreen canvas for the actual 64x64 data
    this.offscreen = document.createElement('canvas');
    this.offscreen.width = this.size;
    this.offscreen.height = this.size;
    this.offCtx = this.offscreen.getContext('2d', { willReadFrequently: true });
  }

  static get observedAttributes() {
    return ['initial-value'];
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (name === 'initial-value' && newValue) {
      const img = new Image();
      img.onload = () => {
        this.offCtx.clearRect(0, 0, this.size, this.size);
        this.offCtx.drawImage(img, 0, 0, this.size, this.size);
        this.updateDisplay();
      };
      img.src = newValue;
    }
  }

  connectedCallback() {
    this.render();
    this.setupEditor();
  }

  render() {
    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; width: 100%; }
        .editor-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
        }

        canvas {
          border: 2px solid #EEE;
          image-rendering: pixelated;
          cursor: crosshair;
          background: white;
          background-image: linear-gradient(45deg, #f0f0f0 25%, transparent 25%), 
                            linear-gradient(-45deg, #f0f0f0 25%, transparent 25%), 
                            linear-gradient(45deg, transparent 75%, #f0f0f0 75%), 
                            linear-gradient(-45deg, transparent 75%, #f0f0f0 75%);
          background-size: 10px 10px;
          border-radius: 8px;
          max-width: 100%;
        }

        .toolbar {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          justify-content: center;
          background: #F5F5F7;
          padding: 12px;
          border-radius: 16px;
          width: 100%;
          box-sizing: border-box;
        }

        .tool-group {
          display: flex;
          gap: 4px;
          align-items: center;
          padding: 0 8px;
          border-right: 1px solid #DDD;
        }

        .tool-group:last-child { border-right: none; }

        .tool-btn {
          width: 36px;
          height: 36px;
          border-radius: 8px;
          border: 2px solid transparent;
          background: white;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.2rem;
          transition: all 0.2s;
        }

        .tool-btn.active {
          border-color: #3A86FF;
          background: #EBF3FF;
        }

        .control-item {
          display: flex;
          flex-direction: column;
          gap: 2px;
          font-size: 0.7rem;
          font-weight: bold;
          color: #86868b;
        }

        input[type="range"] { width: 60px; }
        input[type="color"] { width: 30px; height: 30px; border: none; padding: 0; cursor: pointer; }

        .done-btn {
          background: #3A86FF;
          color: white;
          padding: 12px 24px;
          border-radius: 12px;
          border: none;
          font-weight: 600;
          cursor: pointer;
          width: 100%;
        }
      </style>
      <div class="editor-container">
        <canvas id="canvas" width="320" height="320"></canvas>
        
        <div class="toolbar">
          <div class="tool-group">
            <input type="color" id="color-picker" value="#000000" />
          </div>
          
          <div class="tool-group">
            <button class="tool-btn active" id="pencil-btn" title="Pencil">✏️</button>
            <button class="tool-btn" id="eraser-btn" title="Eraser">🧽</button>
            <button class="tool-btn" id="fill-btn" title="Fill">🪣</button>
          </div>

          <div class="tool-group">
            <div class="control-item">
              <span>Size: <span id="size-val">1</span></span>
              <input type="range" id="brush-size" min="1" max="8" value="1" />
            </div>
          </div>

          <div class="tool-group">
            <div class="control-item">
              <span>Sens: <span id="sens-val">20</span></span>
              <input type="range" id="fill-sens" min="0" max="255" value="20" />
            </div>
          </div>
          
          <button class="tool-btn" id="clear-btn" title="Clear">🗑️</button>
        </div>

        <button class="done-btn" id="save-btn">Save & Finish ✨</button>
      </div>
    `;
  }

  setupEditor() {
    const canvas = this.shadowRoot.querySelector('#canvas');
    const ctx = canvas.getContext('2d');
    
    const updateBrushSize = (val) => {
      this.brushSize = parseInt(val);
      this.shadowRoot.querySelector('#size-val').textContent = val;
    };

    const updateSens = (val) => {
      this.sensitivity = parseInt(val);
      this.shadowRoot.querySelector('#sens-val').textContent = val;
    };

    this.shadowRoot.querySelector('#brush-size').oninput = (e) => updateBrushSize(e.target.value);
    this.shadowRoot.querySelector('#fill-sens').oninput = (e) => updateSens(e.target.value);
    this.shadowRoot.querySelector('#color-picker').oninput = (e) => this.color = e.target.value;

    const draw = (e) => {
      if (!this.isDrawing || this.tool === 'fill') return;
      const rect = canvas.getBoundingClientRect();
      const x = Math.floor((e.clientX - rect.left) / (rect.width / this.size));
      const y = Math.floor((e.clientY - rect.top) / (rect.height / this.size));

      if (this.tool === 'pencil') {
        this.offCtx.fillStyle = this.color;
        this.offCtx.fillRect(x - Math.floor(this.brushSize/2), y - Math.floor(this.brushSize/2), this.brushSize, this.brushSize);
      } else if (this.tool === 'eraser') {
        this.offCtx.clearRect(x - Math.floor(this.brushSize/2), y - Math.floor(this.brushSize/2), this.brushSize, this.brushSize);
      }
      this.updateDisplay();
    };

    canvas.onmousedown = (e) => {
      if (this.tool === 'fill') {
        const rect = canvas.getBoundingClientRect();
        const x = Math.floor((e.clientX - rect.left) / (rect.width / this.size));
        const y = Math.floor((e.clientY - rect.top) / (rect.height / this.size));
        this.floodFill(x, y);
      } else {
        this.isDrawing = true;
        draw(e);
      }
    };
    canvas.onmousemove = draw;
    window.onmouseup = () => this.isDrawing = false;

    // Tool switching
    const tools = ['pencil', 'eraser', 'fill'];
    tools.forEach(t => {
      this.shadowRoot.querySelector(`#${t}-btn`).onclick = (e) => {
        this.tool = t;
        this.shadowRoot.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
        this.shadowRoot.querySelector(`#${t}-btn`).classList.add('active');
      };
    });

    this.shadowRoot.querySelector('#clear-btn').onclick = () => {
      this.offCtx.clearRect(0, 0, this.size, this.size);
      this.updateDisplay();
    };

    this.shadowRoot.querySelector('#save-btn').onclick = () => {
      const dataUrl = this.offscreen.toDataURL('image/png');
      this.dispatchEvent(new CustomEvent('image-processed', {
        detail: { dataUrl },
        bubbles: true,
        composed: true
      }));
    };

    this.updateDisplay();
  }

  updateDisplay() {
    const canvas = this.shadowRoot.querySelector('#canvas');
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.offscreen, 0, 0, canvas.width, canvas.height);
  }

  floodFill(startX, startY) {
    const imageData = this.offCtx.getImageData(0, 0, this.size, this.size);
    const data = imageData.data;
    const targetColor = this.getPixel(data, startX, startY);
    const fillColor = this.hexToRgb(this.color);
    
    if (this.colorsMatch(targetColor, [fillColor.r, fillColor.g, fillColor.b, 255], 0)) return;

    const queue = [[startX, startY]];
    const visited = new Set();

    while (queue.length > 0) {
      const [x, y] = queue.shift();
      const key = `${x},${y}`;
      if (x < 0 || x >= this.size || y < 0 || y >= this.size || visited.has(key)) continue;
      
      const currentColor = this.getPixel(data, x, y);
      if (this.colorsMatch(targetColor, currentColor, this.sensitivity)) {
        this.setPixel(data, x, y, fillColor.r, fillColor.g, fillColor.b, 255);
        visited.add(key);
        queue.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
      }
    }

    this.offCtx.putImageData(imageData, 0, 0);
    this.updateDisplay();
  }

  getPixel(data, x, y) {
    const i = (y * this.size + x) * 4;
    return [data[i], data[i+1], data[i+2], data[i+3]];
  }

  setPixel(data, x, y, r, g, b, a) {
    const i = (y * this.size + x) * 4;
    data[i] = r; data[i+1] = g; data[i+2] = b; data[i+3] = a;
  }

  colorsMatch(c1, c2, sensitivity) {
    return Math.abs(c1[0] - c2[0]) <= sensitivity &&
           Math.abs(c1[1] - c2[1]) <= sensitivity &&
           Math.abs(c1[2] - c2[2]) <= sensitivity &&
           Math.abs(c1[3] - c2[3]) <= sensitivity;
  }

  hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : null;
  }
}

customElements.define('pixel-editor', PixelEditor);
