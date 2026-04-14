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
    return ['value', 'compact'];
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (name === 'value' && oldValue !== newValue) {
      this.setDataUrl(newValue);
    }
    if (name === 'compact') {
      this.render();
      this.setupListeners();
    }
  }

  get isCompact() {
    return this.hasAttribute('compact');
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
    const isCompact = this.isCompact;
    
    let content = '';
    if (step === 'init') {
      content = `
        <div class="hero-box ${isCompact ? 'compact' : ''}" id="start-btn">
          <div class="icon">${isCompact ? '✨' : '✨'}</div>
          <h3>${isCompact ? 'Add Sprite' : 'Click to Start'}</h3>
          ${isCompact ? '' : '<p>Bring your data URL to life!</p>'}
        </div>
      `;
    } else if (step === 'choice') {
      content = `
        <div class="choice-container ${isCompact ? 'compact' : ''}">
          <button class="choice-card" id="choose-import">
            <div class="icon">📸</div>
            ${isCompact ? '' : '<h4>Import Image</h4><span>From your device</span>'}
          </button>
          <button class="choice-card" id="choose-create">
            <div class="icon">🎨</div>
            ${isCompact ? '' : '<h4>Create New</h4><span>64x64 Pixel Editor</span>'}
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
        <div class="result-container ${isCompact ? 'compact' : ''}">
          <div class="preview-box ${isCompact ? 'compact' : ''}">
             <img id="preview" src="${dataUrl}" />
          </div>
          <div class="output-section">
            <div class="textarea-wrapper">
              <img class="inline-preview" src="${dataUrl}" />
              <textarea id="data-url-output" readonly>${dataUrl}</textarea>
            </div>
            <div class="actions ${isCompact ? 'compact' : ''}">
              <button id="copy-btn">Copy</button>
              <button id="edit-btn" class="secondary">Edit</button>
              <button id="restart-btn" class="outline">Clear</button>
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
          border-radius: ${isCompact ? '16px' : '32px'};
          padding: ${isCompact ? '16px' : '32px'};
          box-shadow: ${isCompact ? '0 4px 12px rgba(0,0,0,0.05)' : '0 20px 50px rgba(0,0,0,0.1)'};
          color: #1d1d1f;
          max-width: ${isCompact ? '100%' : '500px'};
          margin: 0 auto;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .hero-box {
          border: 2px dashed #E5E5E5;
          border-radius: 16px;
          padding: 32px 16px;
          text-align: center;
          cursor: pointer;
          transition: all 0.2s;
        }

        .hero-box.compact { padding: 16px; border-width: 1px; }

        .hero-box:hover {
          border-color: #3A86FF;
          background: #f8fbff;
          transform: translateY(-2px);
        }

        .icon { font-size: ${isCompact ? '1.5rem' : '3rem'}; margin-bottom: ${isCompact ? '4px' : '16px'}; }
        h3 { margin: 0; font-size: ${isCompact ? '1rem' : '1.5rem'}; color: #1d1d1f; }
        p { margin: 8px 0 0; color: #86868b; }

        .choice-container {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .choice-card {
          background: #F5F5F7;
          border: none;
          padding: ${isCompact ? '12px' : '24px'};
          border-radius: 16px;
          cursor: pointer;
          transition: all 0.2s;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
        }

        .back-btn {
          background: none;
          border: none;
          color: #3A86FF;
          font-weight: 600;
          cursor: pointer;
          margin-top: 12px;
          width: 100%;
          font-size: 0.8rem;
        }

        .result-container {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .preview-box {
          width: ${isCompact ? '100px' : '200px'};
          height: ${isCompact ? '100px' : '200px'};
          margin: 0 auto;
          background: #f0f0f0;
          background-image: linear-gradient(45deg, #eee 25%, transparent 25%), 
                            linear-gradient(-45deg, #eee 25%, transparent 25%), 
                            linear-gradient(45deg, transparent 75%, #eee 75%), 
                            linear-gradient(-45deg, transparent 75%, #eee 75%);
          background-size: 10px 10px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
        }

        #preview {
          max-width: 100%;
          max-height: 100%;
          image-rendering: pixelated;
        }

        .textarea-wrapper {
          position: relative;
          background: #F5F5F7;
          border-radius: 12px;
          padding: 8px;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .inline-preview {
          width: 32px;
          height: 32px;
          border-radius: 6px;
          background: white;
          object-fit: contain;
          image-rendering: pixelated;
          flex-shrink: 0;
        }

        textarea {
          width: 100%;
          height: 32px;
          border: none;
          background: none;
          font-family: 'SF Mono', monospace;
          font-size: 0.7rem;
          resize: none;
          padding: 8px 0;
          color: #1d1d1f;
        }

        .actions {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
        }

        .actions.compact { grid-template-columns: repeat(3, 1fr); }

        button {
          padding: 10px;
          border-radius: 12px;
          font-weight: 600;
          cursor: pointer;
          border: none;
          font-size: 0.8rem;
        }

        #copy-btn { background: #3A86FF; color: white; }
        #edit-btn { background: #F5F5F7; color: #1d1d1f; }
        #restart-btn { background: #fff; color: #86868b; border: 1px solid #E5E5E5; }
        
        .actions.compact #restart-btn { grid-column: auto; }
        .actions:not(.compact) #restart-btn { grid-column: 1 / span 2; }

        #plugin-mount {
          display: flex;
          flex-direction: column;
          align-items: center;
          width: 100%;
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
      
      // Handle real-time preview from importer
      plugin.addEventListener('image-preview', (e) => {
        this.state.dataUrl = e.detail.dataUrl;
        // If we are in importing mode, we might want to show a small preview elsewhere or just update internal state
      });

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
