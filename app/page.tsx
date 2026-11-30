'use client';

/* eslint-disable @next/next/no-img-element */

import { useState, useRef, DragEvent, ChangeEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

type View = 'wizard' | 'loading' | 'result';
type Step = 1 | 2 | 3;

const MAX_CHARS = 50;
const MAX_FILE_MB = 5;

const fade = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -12 },
};

/**
 * Genera un SVG "dummy" usando el texto y logo del usuario.
 * Retorna un data URL usable como <img src> y descargable.
 */
function buildBannerDataUrl(text: string, logoDataUrl: string | null): string {
  const escape = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // Word-wrap a ~22 caracteres por línea
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  const maxCharsPerLine = 22;
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);

  const startY = 340;
  const lineHeight = 80;
  const textLines = lines
    .map(
      (line, i) =>
        `<text x="80" y="${startY + i * lineHeight}" fill="#ffffff" font-family="Georgia, 'Times New Roman', serif" font-size="60">${escape(line)}</text>`
    )
    .join('');

  const logoPart = logoDataUrl
    ? `<image href="${logoDataUrl}" x="80" y="80" height="100" preserveAspectRatio="xMinYMin meet"/>`
    : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <rect width="1200" height="630" fill="#0a0a0a"/>
    ${logoPart}
    ${textLines}
    <line x1="80" y1="550" x2="240" y2="550" stroke="#ffffff" stroke-width="2"/>
    <text x="80" y="590" fill="#888888" font-family="Helvetica, Arial, sans-serif" font-size="18" letter-spacing="6">PROMOCIÓN</text>
  </svg>`;

  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

export default function HomePage() {
  const [view, setView] = useState<View>('wizard');
  const [step, setStep] = useState<Step>(1);

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [bannerText, setBannerText] = useState('');

  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [resultImage, setResultImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    setError(null);
    if (!file.type.startsWith('image/')) {
      setError('Por favor, sube una imagen válida (PNG, JPG o SVG).');
      return;
    }
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      setError(`El archivo excede los ${MAX_FILE_MB}MB.`);
      return;
    }
    setLogoFile(file);
    const reader = new FileReader();
    reader.onload = (e) => setLogoPreview(e.target?.result as string);
    reader.readAsDataURL(file);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const onDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const handleGenerate = () => {
    setView('loading');
    // Simulamos un proceso de generación con IA
    setTimeout(() => {
      const dataUrl = buildBannerDataUrl(bannerText || 'Tu banner', logoPreview);
      setResultImage(dataUrl);
      setView('result');
    }, 3000);
  };

  const handleReset = () => {
    setView('wizard');
    setStep(1);
    setLogoFile(null);
    setLogoPreview(null);
    setBannerText('');
    setResultImage(null);
    setError(null);
  };

  const handleDownload = () => {
    if (!resultImage) return;
    const link = document.createElement('a');
    link.href = resultImage;
    link.download = `banner-${Date.now()}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <main className="min-h-screen bg-white text-black antialiased">
      <div className="mx-auto flex min-h-screen max-w-2xl flex-col px-6 py-10 sm:px-8">
        {/* Header */}
        <header className="mb-10 flex items-center justify-between border-b border-black pb-6">
          <h1 className="font-serif text-2xl tracking-tight">Banner Studio</h1>
          <span className="text-[10px] uppercase tracking-[0.2em] text-neutral-500">
            MVP · v0.1
          </span>
        </header>

        <AnimatePresence mode="wait">
          {/* ============ WIZARD ============ */}
          {view === 'wizard' && (
            <motion.div key="wizard" {...fade} className="flex flex-1 flex-col">
              {/* Step indicator */}
              <div className="mb-10 flex items-center gap-3">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="flex items-center gap-3">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-medium transition-colors ${
                        step >= n
                          ? 'border-black bg-black text-white'
                          : 'border-neutral-300 text-neutral-400'
                      }`}
                    >
                      {n}
                    </div>
                    {n < 3 && (
                      <div
                        className={`h-px w-6 transition-colors ${
                          step > n ? 'bg-black' : 'bg-neutral-300'
                        }`}
                      />
                    )}
                  </div>
                ))}
              </div>

              <div className="flex-1">
                <AnimatePresence mode="wait">
                  {/* ---------- STEP 1: LOGO ---------- */}
                  {step === 1 && (
                    <motion.div key="s1" {...fade}>
                      <h2 className="mb-2 font-serif text-3xl">Sube tu logo</h2>
                      <p className="mb-8 text-sm text-neutral-500">
                        Formatos aceptados: PNG, JPG, SVG · Máx {MAX_FILE_MB}MB
                      </p>

                      <div
                        onClick={() => fileInputRef.current?.click()}
                        onDrop={onDrop}
                        onDragOver={onDragOver}
                        onDragLeave={() => setIsDragging(false)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            fileInputRef.current?.click();
                          }
                        }}
                        className={`flex aspect-video cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed transition-colors ${
                          isDragging
                            ? 'border-black bg-neutral-50'
                            : 'border-neutral-300 hover:border-neutral-500'
                        }`}
                      >
                        {logoPreview ? (
                          <img
                            src={logoPreview}
                            alt="Vista previa del logo"
                            className="max-h-40 max-w-[80%] object-contain"
                          />
                        ) : (
                          <div className="px-6 text-center">
                            <p className="mb-1 text-sm font-medium">
                              Arrastra tu logo aquí
                            </p>
                            <p className="text-xs text-neutral-500">
                              o haz clic para seleccionar
                            </p>
                          </div>
                        )}
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={onFileChange}
                          className="hidden"
                        />
                      </div>

                      {error && (
                        <p className="mt-3 text-xs text-red-600">{error}</p>
                      )}

                      <button
                        onClick={() => setStep(2)}
                        disabled={!logoFile}
                        className="mt-8 w-full rounded-full bg-black py-4 text-sm font-medium text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        Continuar
                      </button>
                    </motion.div>
                  )}

                  {/* ---------- STEP 2: TEXTO ---------- */}
                  {step === 2 && (
                    <motion.div key="s2" {...fade}>
                      <h2 className="mb-2 font-serif text-3xl">Tu mensaje</h2>
                      <p className="mb-8 text-sm text-neutral-500">
                        Máximo {MAX_CHARS} caracteres.
                      </p>

                      <div className="border-b-2 border-black pb-2">
                        <input
                          type="text"
                          value={bannerText}
                          onChange={(e) =>
                            setBannerText(e.target.value.slice(0, MAX_CHARS))
                          }
                          placeholder="Ej. 2x1 en tacos al pastor"
                          autoFocus
                          className="w-full bg-transparent font-serif text-2xl outline-none placeholder:text-neutral-300"
                        />
                      </div>
                      <div className="mt-2 flex justify-between text-xs text-neutral-500">
                        <span>Promoción, oferta o mensaje corto</span>
                        <span>
                          {bannerText.length}/{MAX_CHARS}
                        </span>
                      </div>

                      <div className="mt-8 flex gap-3">
                        <button
                          onClick={() => setStep(1)}
                          className="rounded-full border border-neutral-300 px-6 py-4 text-sm font-medium transition-colors hover:border-black"
                        >
                          Atrás
                        </button>
                        <button
                          onClick={() => setStep(3)}
                          disabled={!bannerText.trim()}
                          className="flex-1 rounded-full bg-black py-4 text-sm font-medium text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          Continuar
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {/* ---------- STEP 3: GENERAR ---------- */}
                  {step === 3 && (
                    <motion.div key="s3" {...fade}>
                      <h2 className="mb-2 font-serif text-3xl">Todo listo</h2>
                      <p className="mb-8 text-sm text-neutral-500">
                        Revisa los datos y genera tu diseño.
                      </p>

                      <div className="mb-8 space-y-4 rounded-lg border border-neutral-200 p-6">
                        <div className="flex items-center gap-4">
                          {logoPreview && (
                            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded border border-neutral-100 bg-neutral-50 p-1">
                              <img
                                src={logoPreview}
                                alt="Logo"
                                className="max-h-full max-w-full object-contain"
                              />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-[10px] uppercase tracking-widest text-neutral-400">
                              Logo
                            </p>
                            <p className="truncate text-sm">
                              {logoFile?.name}
                            </p>
                          </div>
                        </div>
                        <div className="border-t border-neutral-100 pt-4">
                          <p className="mb-1 text-[10px] uppercase tracking-widest text-neutral-400">
                            Mensaje
                          </p>
                          <p className="font-serif text-lg">“{bannerText}”</p>
                        </div>
                      </div>

                      <div className="flex gap-3">
                        <button
                          onClick={() => setStep(2)}
                          className="rounded-full border border-neutral-300 px-6 py-4 text-sm font-medium transition-colors hover:border-black"
                        >
                          Atrás
                        </button>
                        <button
                          onClick={handleGenerate}
                          className="flex-1 rounded-full bg-black py-4 text-sm font-medium text-white transition-colors hover:bg-neutral-800"
                        >
                          Generar Diseño
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          )}

          {/* ============ LOADING ============ */}
          {view === 'loading' && (
            <motion.div
              key="loading"
              {...fade}
              className="flex flex-1 flex-col items-center justify-center"
            >
              <div className="w-full max-w-sm">
                <div className="relative aspect-[1200/630] w-full overflow-hidden rounded-lg bg-neutral-100">
                  <motion.div
                    initial={{ x: '-100%' }}
                    animate={{ x: '100%' }}
                    transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-neutral-200 to-transparent"
                  />
                </div>
                <div className="mt-6 space-y-3">
                  <div className="h-3 w-2/3 animate-pulse rounded bg-neutral-100" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-neutral-100" />
                </div>
                <p className="mt-10 text-center text-sm text-neutral-500">
                  Generando tu diseño…
                </p>
              </div>
            </motion.div>
          )}

          {/* ============ RESULTADO ============ */}
          {view === 'result' && resultImage && (
            <motion.div key="result" {...fade} className="flex flex-1 flex-col">
              <div className="mb-6 flex items-end justify-between">
                <div>
                  <p className="mb-1 text-[10px] uppercase tracking-widest text-neutral-400">
                    Resultado
                  </p>
                  <h2 className="font-serif text-2xl">Tu banner está listo</h2>
                </div>
                <button
                  onClick={handleReset}
                  className="text-xs text-neutral-500 underline hover:text-black"
                >
                  Empezar de nuevo
                </button>
              </div>

              <div className="overflow-hidden rounded-lg border border-neutral-200 bg-neutral-50">
                <img
                  src={resultImage}
                  alt="Banner generado"
                  className="h-auto w-full"
                />
              </div>

              <button
                onClick={handleDownload}
                className="mt-6 w-full rounded-full bg-black py-4 text-sm font-medium text-white transition-colors hover:bg-neutral-800"
              >
                Descargar
              </button>

              {/*
                ┌──────────────────────────────────────────────────────────┐
                │  FASE 2 · Barra de chat "¿Qué quieres cambiar?"          │
                │  Este div es el punto de anclaje reservado.              │
                │  Será reemplazado por el componente <ChatBar /> cuando   │
                │  se implemente el refinamiento iterativo con IA.         │
                └──────────────────────────────────────────────────────────┘
              */}
              <div
                id="chat-bar-slot"
                className="mt-8 hidden"
                aria-hidden="true"
                data-phase="2-pending"
              >
                {/* <ChatBar bannerId={...} onRefine={...} /> */}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <footer className="mt-12 flex justify-between border-t border-neutral-100 pt-6 text-xs text-neutral-400">
          <span>© {new Date().getFullYear()} Banner Studio</span>
          <span>Hecho para PyMEs</span>
        </footer>
      </div>
    </main>
  );
}