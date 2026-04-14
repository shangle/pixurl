class ImageImporter extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  connectedCallback() {
    this.render();
    this.setupListeners();
  }

  render() {
    this.shadowRoot.innerHTML = `
      <style>
        .importer-btn {
          background: #FB5607;
          color: white;
          padding: 8px 16px;
          border-radius: 20px;
          border: none;
          font-weight: bold;
          cursor: pointer;
          font-size: 0.8rem;
        }

        .hidden-input {
          display: none;
        }

        .filter-controls {
          margin-top: 10px;
          display: none;
          flex-direction: column;
          gap: 10px;
          background: #f0f0f0;
          padding: 15px;
          border-radius: 12px;
        }

        select, input[type="range"] {
          width: 100%;
        }

        label {
          font-size: 0.7rem;
          font-weight: bold;
        }
      </style>
      <button class="importer-btn" id="import-trigger">Import Image 📸</button>
      <input type="file" id="file-input" class="hidden-input" accept="image/*" />
      
      <div class="filter-controls" id="filter-box">
        <label>Retro Filter</label>
        <select id="filter-select">
          <option value="none">None</option>
          <option value="pixel">Pixelate</option>
          <option value="gb">GameBoy</option>
          <option value="retro">Retro Posterize</option>
          <option value="mono">Grayscale</option>
        </select>

        <label>Transparency (Alpha)</label>
        <input type="range" id="alpha-range" min="0" max="1" step="0.1" value="1" />
      </div>
    `;
  }

  setupListeners() {
    const trigger = this.shadowRoot.querySelector('#import-trigger');
    const input = this.shadowRoot.querySelector('#file-input');
    const filterBox = this.shadowRoot.querySelector('#filter-box');

    trigger.addEventListener('click', () => input.click());

    input.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        filterBox.style.display = 'flex';
        this.processImage(file);
      }
    });

    ['filter-select', 'alpha-range'].forEach(id => {
      this.shadowRoot.querySelector(`#${id}`).addEventListener('change', () => {
        if (this.lastImage) this.applyFilters(this.lastImage);
      });
    });
  }

  processImage(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        this.lastImage = img;
        this.applyFilters(img);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  applyFilters(img) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    // Max 128x128
    let w = img.width;
    let h = img.height;
    if (w > 128 || h > 128) {
      const ratio = Math.min(128 / w, 128 / h);
      w *= ratio;
      h *= ratio;
    }

    canvas.width = w;
    canvas.height = h;

    const filter = this.shadowRoot.querySelector('#filter-select').value;
    const alpha = parseFloat(this.shadowRoot.querySelector('#alpha-range').value);

    ctx.globalAlpha = alpha;
    
    if (filter === 'pixel') {
      const smallCanvas = document.createElement('canvas');
      const smallCtx = smallCanvas.getContext('2d');
      smallCanvas.width = w / 4;
      smallCanvas.height = h / 4;
      smallCtx.drawImage(img, 0, 0, smallCanvas.width, smallCanvas.height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(smallCanvas, 0, 0, smallCanvas.width, smallCanvas.height, 0, 0, w, h);
    } else {
      ctx.drawImage(img, 0, 0, w, h);
    }

    if (filter === 'mono') {
      const imageData = ctx.getImageData(0, 0, w, h);
      const data = imageData.data;
      for (let i = 0; i < data.length; i += 4) {
        const avg = (data[i] + data[i + 1] + data[i + 2]) / 3;
        data[i] = avg;
        data[i + 1] = avg;
        data[i + 2] = avg;
      }
      ctx.putImageData(imageData, 0, 0);
    } else if (filter === 'gb') {
      const imageData = ctx.getImageData(0, 0, w, h);
      const data = imageData.data;
      const palette = [[15, 56, 15], [48, 98, 48], [139, 172, 15], [155, 188, 15]];
      for (let i = 0; i < data.length; i += 4) {
        const avg = (data[i] + data[i + 1] + data[i + 2]) / 3;
        const color = palette[Math.floor(avg / 64)] || palette[3];
        data[i] = color[0];
        data[i + 1] = color[1];
        data[i + 2] = color[2];
      }
      ctx.putImageData(imageData, 0, 0);
    } else if (filter === 'retro') {
      const imageData = ctx.getImageData(0, 0, w, h);
      const data = imageData.data;
      for (let i = 0; i < data.length; i += 4) {
        data[i] = Math.round(data[i] / 64) * 64;
        data[i+1] = Math.round(data[i+1] / 64) * 64;
        data[i+2] = Math.round(data[i+2] / 64) * 64;
      }
      ctx.putImageData(imageData, 0, 0);
    }

    const dataUrl = canvas.toDataURL('image/png');
    this.dispatchEvent(new CustomEvent('image-processed', {
      detail: { dataUrl },
      bubbles: true,
      composed: true
    }));
  }
}

customElements.define('image-importer', ImageImporter);
