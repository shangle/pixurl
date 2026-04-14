require('./pixel-editor.js');

describe('PixelEditor', () => {
  it('should initialize without crashing', () => {
    const editor = document.createElement('pixel-editor');
    // In many environments, the constructor runs here or when attached.
    // The bug was in the constructor calling updateUI before render.
    expect(editor).toBeDefined();
  });

  it('should render correctly when connected', () => {
    const editor = document.createElement('pixel-editor');
    document.body.appendChild(editor);
    expect(editor.shadowRoot.innerHTML).toContain('editor-container');
  });
});
