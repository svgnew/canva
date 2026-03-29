import { useState, useCallback, useRef } from 'react';
import { Button, Rows, Text, TextInput, Slider } from '@canva/app-ui-kit';
import { addNativeElement } from '@canva/design';
import { vectorize, simplify } from './api';
import './styles.css';

type AppState = 'idle' | 'uploading' | 'vectorizing' | 'simplifying' | 'adding';

export function App() {
  const [apiKey, setApiKey] = useState('');
  const [state, setState] = useState<AppState>('idle');
  const [error, setError] = useState<string | null>(null);
  const [svgString, setSvgString] = useState<string | null>(null);
  const [maxColors, setMaxColors] = useState(8);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const readFileAsBase64 = useCallback((file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  }, []);

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      if (!apiKey.trim()) {
        setError('Please enter your SVG.new API key first.');
        return;
      }

      setError(null);
      setSvgString(null);

      try {
        setState('uploading');
        const base64 = await readFileAsBase64(file);

        setState('vectorizing');
        const result = await vectorize(apiKey.trim(), base64);
        setSvgString(result.svg);
        setState('idle');
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Vectorization failed';
        setError(message);
        setState('idle');
      }

      // Reset file input so the same file can be selected again
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    },
    [apiKey, readFileAsBase64]
  );

  const handleUploadClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleAddToDesign = useCallback(async () => {
    if (!svgString) return;

    try {
      setState('adding');
      const dataUrl = `data:image/svg+xml;base64,${btoa(svgString)}`;
      await addNativeElement({
        type: 'image',
        dataUrl,
        altText: undefined,
      });
      setState('idle');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to add element';
      setError(message);
      setState('idle');
    }
  }, [svgString]);

  const handleSimplify = useCallback(async () => {
    if (!svgString || !apiKey.trim()) return;

    setError(null);

    try {
      setState('simplifying');
      const result = await simplify(apiKey.trim(), svgString, maxColors);
      setSvgString(result.svg);
      setState('idle');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Simplification failed';
      setError(message);
      setState('idle');
    }
  }, [svgString, apiKey, maxColors]);

  const isBusy = state !== 'idle';

  const statusMessages: Record<AppState, string> = {
    idle: '',
    uploading: 'Reading image...',
    vectorizing: 'Vectorizing image...',
    simplifying: 'Simplifying colors...',
    adding: 'Adding to design...',
  };

  return (
    <div className="app-container">
      <Rows spacing="2u">
        <Text size="large" variant="bold">
          SVG.new Vectorizer
        </Text>

        <Text size="small">
          Convert raster images to clean SVG vectors, then add them to your
          Canva design.
        </Text>

        <TextInput
          placeholder="svk_..."
          value={apiKey}
          onChange={setApiKey}
          disabled={isBusy}
        />

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={handleFileChange}
          className="hidden-input"
        />

        <Button
          variant="primary"
          onClick={handleUploadClick}
          disabled={isBusy || !apiKey.trim()}
          loading={state === 'uploading' || state === 'vectorizing'}
          stretch
        >
          Upload &amp; Vectorize
        </Button>

        {isBusy && statusMessages[state] && (
          <div className="status-text">{statusMessages[state]}</div>
        )}

        {error && <div className="error-message">{error}</div>}

        {svgString && (
          <>
            <Text size="small" variant="bold">
              Preview
            </Text>

            <div
              className="svg-preview"
              dangerouslySetInnerHTML={{ __html: svgString }}
            />

            <Button
              variant="primary"
              onClick={handleAddToDesign}
              disabled={isBusy}
              loading={state === 'adding'}
              stretch
            >
              Add to Design
            </Button>

            <div className="simplify-controls">
              <Rows spacing="1u">
                <div className="slider-label">
                  <Text size="small">Simplify Colors</Text>
                  <span className="color-count">{maxColors}</span>
                </div>

                <Slider
                  min={2}
                  max={32}
                  step={1}
                  value={maxColors}
                  onChange={setMaxColors}
                  disabled={isBusy}
                />

                <Button
                  variant="secondary"
                  onClick={handleSimplify}
                  disabled={isBusy}
                  loading={state === 'simplifying'}
                  stretch
                >
                  Simplify
                </Button>
              </Rows>
            </div>
          </>
        )}
      </Rows>
    </div>
  );
}
