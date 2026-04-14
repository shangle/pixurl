class PixUrl extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.state = {
      dataUrl: '',
      history: []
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
    this.updateUI();
  }

  updateUI() {
    const preview = this.shadowRoot.querySelector('#preview');
    const textarea = this.shadowRoot.querySelector('#data-url-output');
    if (preview) preview.src = this.state.dataUrl || 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
    if (textarea) textarea.value = this.state.dataUrl;
  }

  render() {
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
          background: #fff;
          border-radius: 24px;
          padding: 24px;
          box-shadow: 0 10px 40px rgba(0,0,0,0.05);
          color: #333;
          border: 4px solid #FFED00;
        }

        .container {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .header {
          text-align: center;
          margin-bottom: 10px;
        }

        h2 {
          margin: 0;
          color: #FF006E;
          font-size: 1.8rem;
          text-transform: uppercase;
          letter-spacing: 2px;
        }

        .preview-box {
          width: 256px;
          height: 256px;
          margin: 0 auto;
          border: 6px dashed #3A86FF;
          border-radius: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          background-color: #f8f9fa;
          background-image: linear-gradient(45deg, #eee 25%, transparent 25%), 
                            linear-gradient(-45deg, #eee 25%, transparent 25%), 
                            linear-gradient(45deg, transparent 75%, #eee 75%), 
                            linear-gradient(-45deg, transparent 75%, #eee 75%);
          background-size: 20px 20px;
          background-position: 0 0, 0 10px, 10px -10px, -10px 0px;
          overflow: hidden;
        }

        #preview {
          max-width: 100%;
          max-height: 100%;
          image-rendering: pixelated;
        }

        .output-section {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        label {
          font-weight: bold;
          color: #8338EC;
          font-size: 0.9rem;
        }

        textarea {
          width: 100%;
          height: 100px;
          border: 2px solid #ddd;
          border-radius: 12px;
          padding: 12px;
          box-sizing: border-box;
          font-family: monospace;
          font-size: 0.8rem;
          resize: none;
          background: #fafafa;
        }

        textarea:focus {
          outline: none;
          border-color: #3A86FF;
        }

        .actions {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        button {
          background: #FFBE0B;
          border: none;
          padding: 12px;
          border-radius: 12px;
          color: #000;
          font-weight: bold;
          cursor: pointer;
          transition: transform 0.1s, background 0.2s;
        }

        button:active {
          transform: scale(0.95);
        }

        button.primary {
          background: #3A86FF;
          color: white;
        }

        .plugin-zone {
          border-top: 2px solid #eee;
          padding-top: 20px;
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          justify-content: center;
        }
      </style>
      <div class="container">
        <div class="header">
          <h2>PixUrl ✨</h2>
        </div>
        
        <div class="preview-box">
          <img id="preview" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" />
        </div>

        <div class="output-section">
          <label>Data URL Output</label>
          <textarea id="data-url-output" readonly placeholder="Your magic data URL will appear here..."></textarea>
        </div>

        <div class="actions">
          <button id="copy-btn">Copy to Clipboard</button>
          <button id="clear-btn" class="primary">Clear</button>
        </div>

        <div class="plugin-zone" id="plugins">
          <!-- Plugins will be injected here -->
        </div>
      </div>
    `;
  }

  setupListeners() {
    this.shadowRoot.querySelector('#copy-btn').addEventListener('click', () => {
      const textarea = this.shadowRoot.querySelector('#data-url-output');
      textarea.select();
      document.execCommand('copy');
      alert('Copied! 🎨');
    });

    this.shadowRoot.querySelector('#clear-btn').addEventListener('click', () => {
      this.setDataUrl('');
    });
  }

  // API for plugins
  registerPlugin(pluginElement) {
    this.shadowRoot.querySelector('#plugins').appendChild(pluginElement);
  }
}

customElements.define('pixurl-utility', PixUrl);
