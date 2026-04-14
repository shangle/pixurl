class PixUrl extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.state = {
      dataUrl: '',
      step: 'init' // init, choice, importing, creating, result
    };
  }

  connectedCallback() {
    this.render();
    this.setupListeners();
  }

  static get observedAttributes() {
    return ['value'];
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (name === 'value' && oldValue !== newValue) {
      this.setDataUrl(newValue);
    }
  }

  setDataUrl(url) {
    this.state.dataUrl = url;
    if (url) this.setStep('result');
    else this.setStep('init');
  }

  setStep(step) {
    this.state.step = step;
    this.render();
    this.setupListeners();
  }

  render() {
    const { step, dataUrl } = this.state;
    
    let content = '';
    if (step === 'init') {
      content = `
        <div class="hero-box" id="start-btn">
          <div class="icon">✨</div>
          <h3>Click to Start</h3>
          <p>Bring your data URL to life!</p>
        </div>
      `;
    } else if (step === 'choice') {
      content = `
        <div class="choice-container">
          <button class="choice-card" id="choose-import">
            <div class="icon">📸</div>
            <h4>Import Image</h4>
            <span>From your device</span>
          </button>
          <button class="choice-card" id="choose-create">
            <div class="icon">🎨</div>
            <h4>Create New</h4>
            <span>64x64 Pixel Editor</span>
          </button>
        </div>
        <button class="back-btn" id="go-back">← Back</button>
      `;
    } else if (step === 'importing' || step === 'creating') {
      content = `
        <div id="plugin-mount"></div>
        <button class="back-btn" id="go-back">← Cancel</button>
      `;
    } else if (step === 'result') {
      content = `
        <div class="result-container">
          <div class="preview-box">
             <img id="preview" src="${dataUrl}" />
          </div>
          <div class="output-section">
            <div class="textarea-wrapper">
              <img class="inline-preview" src="${dataUrl}" />
              <textarea id="data-url-output" readonly>${dataUrl}</textarea>
            </div>
            <div class="actions">
              <button id="copy-btn">Copy URL</button>
              <button id="edit-btn" class="secondary">Edit Again</button>
              <button id="restart-btn" class="outline">Start Over</button>
            </div>
          </div>
        </div>
      `;
    }

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          font-family: 'Inter', system-ui, -apple-system, sans-serif;
          background: #fff;
          border-radius: 32px;
          padding: 32px;
          box-shadow: 0 20px 50px rgba(0,0,0,0.1);
          color: #1d1d1f;
          max-width: 500px;
          margin: 0 auto;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .hero-box {
          border: 4px dashed #E5E5E5;
          border-radius: 24px;
          padding: 48px 24px;
          text-align: center;
          cursor: pointer;
          transition: all 0.2s;
        }

        .hero-box:hover {
          border-color: #3A86FF;
          background: #f8fbff;
          transform: translateY(-4px);
        }

        .icon { font-size: 3rem; margin-bottom: 16px; }
        h3 { margin: 0; font-size: 1.5rem; color: #1d1d1f; }
        p { margin: 8px 0 0; color: #86868b; }

        .choice-container {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }

        .choice-card {
          background: #F5F5F7;
          border: none;
          padding: 24px;
          border-radius: 24px;
          cursor: pointer;
          transition: all 0.2s;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
        }

        .choice-card:hover {
          background: #E8E8ED;
          transform: translateY(-4px);
        }

        .choice-card h4 { margin: 12px 0 4px; }
        .choice-card span { font-size: 0.8rem; color: #86868b; }

        .back-btn {
          background: none;
          border: none;
          color: #3A86FF;
          font-weight: 600;
          cursor: pointer;
          margin-top: 20px;
          width: 100%;
        }

        .result-container {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .preview-box {
          width: 200px;
          height: 200px;
          margin: 0 auto;
          background: #f0f0f0;
          background-image: linear-gradient(45deg, #eee 25%, transparent 25%), 
                            linear-gradient(-45deg, #eee 25%, transparent 25%), 
                            linear-gradient(45deg, transparent 75%, #eee 75%), 
                            linear-gradient(-45deg, transparent 75%, #eee 75%);
          background-size: 20px 20px;
          border-radius: 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          box-shadow: inset 0 2px 10px rgba(0,0,0,0.05);
        }

        #preview {
          max-width: 100%;
          max-height: 100%;
          image-rendering: pixelated;
        }

        .textarea-wrapper {
          position: relative;
          background: #F5F5F7;
          border-radius: 16px;
          padding: 12px;
          display: flex;
          align-items: center;
          gap: 12px;
          border: 2px solid transparent;
          transition: border-color 0.2s;
        }

        .textarea-wrapper:focus-within {
          border-color: #3A86FF;
        }

        .inline-preview {
          width: 40px;
          height: 40px;
          border-radius: 8px;
          background: white;
          object-fit: contain;
          image-rendering: pixelated;
          flex-shrink: 0;
          box-shadow: 0 2px 5px rgba(0,0,0,0.1);
        }

        textarea {
          width: 100%;
          height: 40px;
          border: none;
          background: none;
          font-family: 'SF Mono', monospace;
          font-size: 0.75rem;
          resize: none;
          padding: 10px 0;
          color: #1d1d1f;
        }

        textarea:focus { outline: none; }

        .actions {
          display: grid;
          grid-template-columns: 2fr 1fr;
          grid-template-rows: auto auto;
          gap: 12px;
          margin-top: 20px;
        }

        button {
          padding: 14px;
          border-radius: 16px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          border: none;
        }

        #copy-btn { background: #3A86FF; color: white; grid-column: 1; }
        #edit-btn { background: #F5F5F7; color: #1d1d1f; grid-column: 2; }
        #restart-btn { background: #fff; color: #86868b; border: 1px solid #E5E5E5; grid-column: 1 / span 2; }

        button:active { transform: scale(0.98); }
        
        #plugin-mount {
          display: flex;
          flex-direction: column;
          align-items: center;
        }
      </style>
      <div class="wizard-container">
        ${content}
      </div>
    `;

    if (step === 'importing' || step === 'creating') {
      const mount = this.shadowRoot.querySelector('#plugin-mount');
      const plugin = step === 'importing' ? document.createElement('image-importer') : document.createElement('pixel-editor');
      if (step === 'creating' && this.state.dataUrl) {
         // Pass current image to editor
         plugin.setAttribute('initial-value', this.state.dataUrl);
      }
      mount.appendChild(plugin);
    }
  }

  setupListeners() {
    const { step } = this.state;

    if (step === 'init') {
      this.shadowRoot.querySelector('#start-btn').onclick = () => this.setStep('choice');
    } else if (step === 'choice') {
      this.shadowRoot.querySelector('#choose-import').onclick = () => this.setStep('importing');
      this.shadowRoot.querySelector('#choose-create').onclick = () => this.setStep('creating');
      this.shadowRoot.querySelector('#go-back').onclick = () => this.setStep('init');
    } else if (step === 'importing' || step === 'creating') {
      this.shadowRoot.querySelector('#go-back').onclick = () => this.setStep('choice');
    } else if (step === 'result') {
      this.shadowRoot.querySelector('#copy-btn').onclick = () => {
        const t = this.shadowRoot.querySelector('#data-url-output');
        t.select();
        document.execCommand('copy');
        alert('Copied! 🎨');
      };
      this.shadowRoot.querySelector('#edit-btn').onclick = () => this.setStep('creating');
      this.shadowRoot.querySelector('#restart-btn').onclick = () => {
        this.state.dataUrl = '';
        this.setStep('init');
      };
    }
  }

  // API for plugins
  registerPlugin(pluginElement) {
    // No longer using this static registration as we mount on the fly
  }
}

customElements.define('pixurl-utility', PixUrl);
