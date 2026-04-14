class PixelEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.size = 64;
    this.scale = 8;
    this.isDrawing = false;
    this.color = '#000000';
    this.tool = 'pencil';
  }

  connectedCallback() {
    this.render();
    this.setupEditor();
  }

  render() {
    this.shadowRoot.innerHTML = `
      <style>
        .editor-btn {
          background: #3A86FF;
          color: white;
          padding: 8px 16px;
          border-radius: 20px;
          border: none;
          font-weight: bold;
          cursor: pointer;
          font-size: 0.8rem;
        }

        .modal {
          display: none;
          position: fixed;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          background: white;
          padding: 30px;
          border-radius: 32px;
          box-shadow: 0 20px 60px rgba(0,0,0,0.2);
          z-index: 1000;
          border: 8px solid #FFBE0B;
        }

        .overlay {
          display: none;
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: rgba(0,0,0,0.5);
          z-index: 999;
          backdrop-filter: blur(4px);
        }

        canvas {
          border: 2px solid #333;
          image-rendering: pixelated;
          cursor: crosshair;
          background: white;
          background-image: linear-gradient(45deg, #eee 25%, transparent 25%), 
                            linear-gradient(-45deg, #eee 25%, transparent 25%), 
                            linear-gradient(45deg, transparent 75%, #eee 75%), 
                            linear-gradient(-45deg, transparent 75%, #eee 75%);
          background-size: 16px 16px;
          background-position: 0 0, 0 8px, 8px -8px, -8px 0px;
        }

        .toolbar {
          margin-top: 15px;
          display: flex;
          gap: 10px;
          align-items: center;
          justify-content: center;
        }

        .tool-btn {
          padding: 8px;
          border-radius: 8px;
          border: 2px solid #ddd;
          background: white;
          cursor: pointer;
        }

        .tool-btn.active {
          border-color: #FF006E;
          background: #FFF0F5;
        }

        .save-btn {
          background: #8338EC;
          color: white;
          padding: 10px 20px;
          border-radius: 20px;
          border: none;
          font-weight: bold;
          cursor: pointer;
          margin-top: 20px;
          width: 100%;
        }
      </style>
      <button class="editor-btn" id="open-editor">Create New 🎨</button>
      
      <div class="overlay" id="overlay"></div>
      <div class="modal" id="modal">
        <canvas id="canvas" width="512" height="512"></canvas>
        <div class="toolbar">
          <input type="color" id="color-picker" value="#000000" />
          <button class="tool-btn active" id="pencil-btn">✏️</button>
          <button class="tool-btn" id="eraser-btn">🧽</button>
          <button class="tool-btn" id="clear-btn">🗑️</button>
        </div>
        <button class="save-btn" id="save-btn">Done! ✨</button>
      </div>
    `;
  }

  setupEditor() {
    const canvas = this.shadowRoot.querySelector('#canvas');
    const ctx = canvas.getContext('2d');
    const offscreen = document.createElement('canvas');
    offscreen.width = this.size;
    offscreen.height = this.size;
    const offCtx = offscreen.getContext('2d');

    const modal = this.shadowRoot.querySelector('#modal');
    const overlay = this.shadowRoot.querySelector('#overlay');
    const openBtn = this.shadowRoot.querySelector('#open-editor');
    const saveBtn = this.shadowRoot.querySelector('#save-btn');

    openBtn.addEventListener('click', () => {
      modal.style.display = 'block';
      overlay.style.display = 'block';
    });

    overlay.addEventListener('click', () => {
      modal.style.display = 'none';
      overlay.style.display = 'none';
    });

    const draw = (e) => {
      if (!this.isDrawing) return;
      const rect = canvas.getBoundingClientRect();
      const x = Math.floor((e.clientX - rect.left) / this.scale);
      const y = Math.floor((e.clientY - rect.top) / this.scale);

      if (this.tool === 'pencil') {
        offCtx.fillStyle = this.color;
        offCtx.fillRect(x, y, 1, 1);
      } else {
        offCtx.clearRect(x, y, 1, 1);
      }
      this.updateDisplay(ctx, offscreen);
    };

    canvas.addEventListener('mousedown', (e) => { this.isDrawing = true; draw(e); });
    canvas.addEventListener('mousemove', draw);
    window.addEventListener('mouseup', () => { this.isDrawing = false; });

    this.shadowRoot.querySelector('#pencil-btn').addEventListener('click', (e) => {
      this.tool = 'pencil';
      this.updateTools(e.target);
    });
    this.shadowRoot.querySelector('#eraser-btn').addEventListener('click', (e) => {
      this.tool = 'eraser';
      this.updateTools(e.target);
    });
    this.shadowRoot.querySelector('#clear-btn').addEventListener('click', () => {
      offCtx.clearRect(0, 0, this.size, this.size);
      this.updateDisplay(ctx, offscreen);
    });
    this.shadowRoot.querySelector('#color-picker').addEventListener('input', (e) => {
      this.color = e.target.value;
    });

    saveBtn.addEventListener('click', () => {
      const dataUrl = offscreen.toDataURL('image/png');
      this.dispatchEvent(new CustomEvent('image-processed', {
        detail: { dataUrl },
        bubbles: true,
        composed: true
      }));
      modal.style.display = 'none';
      overlay.style.display = 'none';
    });
  }

  updateDisplay(ctx, offscreen) {
    ctx.clearRect(0, 0, 512, 512);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(offscreen, 0, 0, 512, 512);
  }

  updateTools(activeBtn) {
    this.shadowRoot.querySelectorAll('.tool-btn').forEach(btn => btn.classList.remove('active'));
    activeBtn.classList.add('active');
  }
}

customElements.define('pixel-editor', PixelEditor);
