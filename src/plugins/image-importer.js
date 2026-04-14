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
          <option value="nes">NES Classic</option>
          <option value="sega">SEGA Master System</option>
          <option value="retro">Retro Posterize</option>
          <option value="mono">Grayscale</option>
        </select>

        <label>Transparency (Alpha)</label>
        <input type="range" id="alpha-range" min="0" max="1" step="0.1" value="1" />
        
        <button class="importer-btn" id="confirm-btn" style="margin-top:10px; background:#3A86FF;">Use This Image ✨</button>
      </div>
    `;
  }

  setupListeners() {
    const trigger = this.shadowRoot.querySelector('#import-trigger');
    const input = this.shadowRoot.querySelector('#file-input');
    const filterBox = this.shadowRoot.querySelector('#filter-box');
    const confirmBtn = this.shadowRoot.querySelector('#confirm-btn');

    trigger.addEventListener('click', () => input.click());

    input.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        filterBox.style.display = 'flex';
        trigger.style.display = 'none';
        this.processImage(file);
      }
    });

    ['filter-select', 'alpha-range'].forEach(id => {
      this.shadowRoot.querySelector(`#${id}`).addEventListener('change', () => {
        if (this.lastImage) this.applyFilters(this.lastImage);
      });
    });

    confirmBtn.onclick = () => {
      if (this.currentDataUrl) {
        this.dispatchEvent(new CustomEvent('image-processed', {
          detail: { dataUrl: this.currentDataUrl },
          bubbles: true,
          composed: true
        }));
      }
    };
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

    const imageData = ctx.getImageData(0, 0, w, h);
    const data = imageData.data;

    // ... (rest of filter logic remains the same)
    if (filter === 'mono') {
      for (let i = 0; i < data.length; i += 4) {
        const avg = (data[i] + data[i + 1] + data[i + 2]) / 3;
        data[i] = avg; data[i + 1] = avg; data[i + 2] = avg;
      }
      ctx.putImageData(imageData, 0, 0);
    } else if (filter === 'gb') {
      const palette = [[15, 56, 15], [48, 98, 48], [139, 172, 15], [155, 188, 15]];
      for (let i = 0; i < data.length; i += 4) {
        const avg = (data[i] + data[i + 1] + data[i + 2]) / 3;
        const color = palette[Math.floor(avg / 64)] || palette[3];
        data[i] = color[0]; data[i + 1] = color[1]; data[i + 2] = color[2];
      }
      ctx.putImageData(imageData, 0, 0);
    } else if (filter === 'nes') {
      const nesPalette = [[0,0,0], [255,255,255], [0,30,116], [8,16,144], [48,0,136], [68,0,100], [92,0,48], [84,4,0], [60,24,0], [32,42,0], [8,58,0], [0,64,0], [0,60,0], [0,50,60], [140,140,140], [0,115,239], [35,59,239], [131,0,243], [191,0,191], [231,0,91], [219,43,0], [203,79,15], [139,115,0], [0,151,0], [0,171,0], [0,147,59], [0,131,139], [236,238,236], [76,154,236], [120,124,236], [176,98,236], [228,84,236], [236,88,180], [236,106,100], [212,136,32], [160,170,0], [116,196,0], [76,208,32], [56,204,108], [56,180,204], [236,238,236], [168,204,236], [188,188,236], [212,178,236], [236,174,236], [236,174,212], [236,180,176], [228,196,144], [204,210,120], [180,222,120], [168,226,144], [152,226,180], [160,214,228]];
      for (let i = 0; i < data.length; i += 4) {
        if(data[i+3] === 0) continue;
        let r = data[i], g = data[i+1], b = data[i+2];
        let minDist = Infinity, best = nesPalette[0];
        for(let p of nesPalette) {
          let dist = Math.pow(p[0]-r,2) + Math.pow(p[1]-g,2) + Math.pow(p[2]-b,2);
          if(dist < minDist) { minDist = dist; best = p; }
        }
        data[i] = best[0]; data[i+1] = best[1]; data[i+2] = best[2];
      }
      ctx.putImageData(imageData, 0, 0);
    } else if (filter === 'sega') {
      for (let i = 0; i < data.length; i += 4) {
        if(data[i+3] === 0) continue;
        data[i] = Math.round(data[i] / 85) * 85;
        data[i+1] = Math.round(data[i+1] / 85) * 85;
        data[i+2] = Math.round(data[i+2] / 85) * 85;
      }
      ctx.putImageData(imageData, 0, 0);
    } else if (filter === 'retro') {
      for (let i = 0; i < data.length; i += 4) {
        if(data[i+3] === 0) continue;
        data[i] = Math.round(data[i] / 64) * 64;
        data[i+1] = Math.round(data[i+1] / 64) * 64;
        data[i+2] = Math.round(data[i+2] / 64) * 64;
      }
      ctx.putImageData(imageData, 0, 0);
    }

    this.currentDataUrl = canvas.toDataURL('image/png');
    // Preview in main utility
    this.dispatchEvent(new CustomEvent('image-preview', {
      detail: { dataUrl: this.currentDataUrl },
      bubbles: true,
      composed: true
    }));
  }
}

customElements.define('image-importer', ImageImporter);
