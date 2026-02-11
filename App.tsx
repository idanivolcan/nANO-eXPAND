
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { 
  Upload, 
  Expand, 
  Download, 
  Trash2, 
  ArrowLeftRight, 
  ImageIcon, 
  AlertCircle, 
  Undo2, 
  Redo2, 
  History,
  Lock,
  Unlock,
  Wand2,
  Sparkles
} from 'lucide-react';
import { Button } from './components/Button';
import { performOutpaint, performEdit } from './services/geminiService';
import { ExpansionDirection, ExpansionScale, ImageState } from './types';
import { DIRECTIONS, SCALES } from './constants';

const App: React.FC = () => {
  const [imageState, setImageState] = useState<ImageState>({
    original: null,
    processed: null,
    history: [],
    currentIndex: -1,
    isLoading: false,
    error: null,
  });

  const [settings, setSettings] = useState<{ 
    direction: ExpansionDirection; 
    scale: ExpansionScale;
    lockAspectRatio: boolean;
    editPrompt: string;
  }>({
    direction: 'all',
    scale: '1.5',
    lockAspectRatio: false,
    editPrompt: '',
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      setImageState({
        original: result,
        processed: null,
        history: [result],
        currentIndex: 0,
        isLoading: false,
        error: null,
      });
    };
    reader.readAsDataURL(file);
  };

  const updateHistoryWithResult = (result: string) => {
    setImageState(prev => {
      const newHistory = prev.history.slice(0, prev.currentIndex + 1);
      newHistory.push(result);
      return {
        ...prev,
        processed: result,
        history: newHistory,
        currentIndex: newHistory.length - 1,
        isLoading: false,
        error: null
      };
    });
  };

  const handleOutpaint = async () => {
    const currentSrc = imageState.processed || imageState.original;
    if (!currentSrc) return;

    setImageState(prev => ({ ...prev, isLoading: true, error: null }));
    try {
      const result = await performOutpaint(
        currentSrc,
        settings.direction,
        settings.scale,
        settings.lockAspectRatio
      );
      updateHistoryWithResult(result);
    } catch (err: any) {
      setImageState(prev => ({ 
        ...prev, 
        isLoading: false, 
        error: err.message || "Something went wrong during outpainting." 
      }));
    }
  };

  const handleEdit = async () => {
    const currentSrc = imageState.processed || imageState.original;
    if (!currentSrc || !settings.editPrompt.trim()) return;

    setImageState(prev => ({ ...prev, isLoading: true, error: null }));
    try {
      const result = await performEdit(currentSrc, settings.editPrompt);
      updateHistoryWithResult(result);
      setSettings(s => ({ ...s, editPrompt: '' })); // Clear prompt after use
    } catch (err: any) {
      setImageState(prev => ({ 
        ...prev, 
        isLoading: false, 
        error: err.message || "Something went wrong during editing." 
      }));
    }
  };

  const undo = () => {
    if (imageState.currentIndex > 0) {
      const nextIndex = imageState.currentIndex - 1;
      setImageState(prev => ({
        ...prev,
        currentIndex: nextIndex,
        processed: nextIndex === 0 ? null : prev.history[nextIndex],
        error: null
      }));
    }
  };

  const redo = () => {
    if (imageState.currentIndex < imageState.history.length - 1) {
      const nextIndex = imageState.currentIndex + 1;
      setImageState(prev => ({
        ...prev,
        currentIndex: nextIndex,
        processed: prev.history[nextIndex],
        error: null
      }));
    }
  };

  const selectHistoryItem = (index: number) => {
    setImageState(prev => ({
      ...prev,
      currentIndex: index,
      processed: index === 0 ? null : prev.history[index],
      error: null
    }));
  };

  const downloadImage = () => {
    const target = imageState.processed || imageState.original;
    if (!target) return;
    const link = document.createElement('a');
    link.href = target;
    link.download = `nano-banana-edit-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const reset = () => {
    setImageState({
      original: null,
      processed: null,
      history: [],
      currentIndex: -1,
      isLoading: false,
      error: null,
    });
  };

  const currentDisplayImage = imageState.processed || imageState.original;

  return (
    <div className="min-h-screen bg-[#fafafa] flex flex-col items-center p-4 md:p-8">
      {/* Header */}
      <header className="w-full max-w-6xl flex justify-between items-center mb-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#FFE135] rounded-xl flex items-center justify-center shadow-lg banana-shadow">
            <Sparkles className="w-6 h-6 text-black" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Nano Banana Studio</h1>
            <p className="text-sm text-gray-500 font-medium">Expand & Edit with AI</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {imageState.history.length > 1 && (
            <>
              <Button 
                variant="ghost" 
                onClick={undo} 
                disabled={imageState.currentIndex <= 0}
                className="px-2"
                title="Undo"
              >
                <Undo2 className="w-5 h-5" />
              </Button>
              <Button 
                variant="ghost" 
                onClick={redo} 
                disabled={imageState.currentIndex >= imageState.history.length - 1}
                className="px-2"
                title="Redo"
              >
                <Redo2 className="w-5 h-5" />
              </Button>
            </>
          )}
          {imageState.original && (
            <Button variant="ghost" onClick={reset}>
              <Trash2 className="w-4 h-4" />
              <span className="hidden sm:inline">Clear</span>
            </Button>
          )}
        </div>
      </header>

      <main className="w-full max-w-6xl flex-1 flex flex-col items-center">
        {!imageState.original ? (
          /* Upload State */
          <div 
            className="w-full max-w-2xl aspect-[4/3] bg-white border-2 border-dashed border-gray-200 rounded-3xl flex flex-col items-center justify-center p-12 hover:border-[#FFE135] transition-colors cursor-pointer group relative shadow-sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileUpload} 
              className="hidden" 
              accept="image/*"
            />
            <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-6 group-hover:bg-[#FFFDE7] transition-colors">
              <Upload className="w-10 h-10 text-gray-400 group-hover:text-[#FFE135]" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Drop your image here</h3>
            <p className="text-gray-400 text-center max-w-xs">Upload an image to start outpainting or editing with Gemini 2.5 Flash Image.</p>
          </div>
        ) : (
          /* Workspace State */
          <div className="w-full flex flex-col lg:flex-row gap-8 items-start">
            {/* Viewport Area */}
            <div className="flex-1 w-full bg-white rounded-3xl p-6 shadow-sm border border-gray-100 min-h-[500px] flex flex-col">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <ArrowLeftRight className="w-4 h-4 text-gray-400" />
                  <span className="text-sm font-medium text-gray-500 uppercase tracking-wider">Canvas Workspace</span>
                </div>
                {currentDisplayImage && (
                  <Button variant="secondary" onClick={downloadImage}>
                    <Download className="w-4 h-4" />
                    Download
                  </Button>
                )}
              </div>

              <div className="flex-1 flex flex-col items-center justify-center bg-gray-50 rounded-2xl relative overflow-hidden group">
                {imageState.isLoading && (
                  <div className="absolute inset-0 z-10 bg-white/60 backdrop-blur-sm flex flex-col items-center justify-center gap-4">
                     <div className="w-16 h-16 bg-[#FFE135] rounded-full flex items-center justify-center animate-bounce">
                        <Wand2 className="w-8 h-8 text-black" />
                     </div>
                     <p className="text-sm font-bold text-gray-700">AI is working its magic...</p>
                  </div>
                )}
                
                <img 
                  src={currentDisplayImage || ''} 
                  alt="Current Workspace" 
                  className="max-w-full max-h-[65vh] object-contain transition-all duration-300 rounded-lg"
                />

                {imageState.error && (
                  <div className="absolute bottom-6 left-6 right-6 p-4 bg-red-50 rounded-xl border border-red-100 flex items-center gap-3 text-red-600 shadow-lg">
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                    <p className="text-sm font-medium">{imageState.error}</p>
                  </div>
                )}
              </div>

              {/* History Bar */}
              {imageState.history.length > 1 && (
                <div className="mt-8 border-t border-gray-100 pt-6">
                   <div className="flex items-center gap-2 mb-4 text-gray-400">
                      <History className="w-4 h-4" />
                      <span className="text-xs font-bold uppercase tracking-widest">History</span>
                   </div>
                   <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
                      {imageState.history.map((src, idx) => (
                        <button
                          key={idx}
                          onClick={() => selectHistoryItem(idx)}
                          className={`flex-shrink-0 w-20 h-20 rounded-xl overflow-hidden border-2 transition-all ${
                            imageState.currentIndex === idx ? 'border-[#FFE135] scale-105 shadow-md' : 'border-transparent opacity-60 hover:opacity-100'
                          }`}
                        >
                          <img src={src} className="w-full h-full object-cover" alt={`State ${idx}`} />
                        </button>
                      ))}
                   </div>
                </div>
              )}
            </div>

            {/* Sidebar Controls */}
            <aside className="w-full lg:w-80 space-y-6">
              
              {/* Expansion Section */}
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
                <h4 className="font-semibold mb-6 flex items-center gap-2">
                   <Expand className="w-4 h-4 text-gray-600" />
                   Generative Expand
                </h4>

                <div className="space-y-5">
                  <div className="flex items-center justify-between bg-gray-50 p-3 rounded-2xl">
                    <div className="flex items-center gap-2">
                      {settings.lockAspectRatio ? <Lock className="w-4 h-4 text-[#FFE135]" /> : <Unlock className="w-4 h-4 text-gray-400" />}
                      <span className="text-sm font-medium">Lock Aspect Ratio</span>
                    </div>
                    <button 
                      onClick={() => setSettings(s => ({ ...s, lockAspectRatio: !s.lockAspectRatio }))}
                      className={`w-12 h-6 rounded-full transition-colors relative ${settings.lockAspectRatio ? 'bg-[#FFE135]' : 'bg-gray-200'}`}
                    >
                      <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${settings.lockAspectRatio ? 'left-7' : 'left-1'}`} />
                    </button>
                  </div>

                  <div className={settings.lockAspectRatio ? 'opacity-40 pointer-events-none' : ''}>
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3 block">Direction</label>
                    <div className="grid grid-cols-2 gap-2">
                      {DIRECTIONS.map(dir => (
                        <button
                          key={dir.id}
                          onClick={() => setSettings(s => ({ ...s, direction: dir.id as ExpansionDirection }))}
                          className={`px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                            settings.direction === dir.id 
                            ? 'bg-black text-white shadow-md' 
                            : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                          }`}
                        >
                          {dir.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3 block">Multiplier</label>
                    <div className="flex gap-2">
                      {SCALES.map(scale => (
                        <button
                          key={scale.value}
                          onClick={() => setSettings(s => ({ ...s, scale: scale.value as ExpansionScale }))}
                          className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${
                            settings.scale === scale.value 
                            ? 'bg-[#FFE135] text-black shadow-sm font-bold' 
                            : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                          }`}
                        >
                          {scale.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <Button 
                    className="w-full py-3.5 rounded-2xl font-bold shadow-lg banana-shadow" 
                    isLoading={imageState.isLoading}
                    onClick={handleOutpaint}
                  >
                    Expand Canvas
                  </Button>
                </div>
              </div>

              {/* Editing Section */}
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
                <h4 className="font-semibold mb-6 flex items-center gap-2">
                   <Wand2 className="w-4 h-4 text-gray-600" />
                   AI Editing
                </h4>

                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3 block">Instruction</label>
                    <textarea 
                      placeholder="e.g. 'Add a vintage filter', 'Remove the person in background'..."
                      value={settings.editPrompt}
                      onChange={(e) => setSettings(s => ({ ...s, editPrompt: e.target.value }))}
                      className="w-full h-24 p-4 bg-gray-50 border border-gray-100 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FFE135] focus:bg-white transition-all resize-none"
                    />
                  </div>

                  <Button 
                    variant="primary"
                    className="w-full py-3.5 rounded-2xl font-bold shadow-md bg-black text-white hover:bg-gray-800" 
                    isLoading={imageState.isLoading}
                    disabled={!settings.editPrompt.trim()}
                    onClick={handleEdit}
                  >
                    Magic Edit
                  </Button>
                </div>
              </div>

              <div className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100">
                 <h5 className="text-xs font-bold text-gray-400 uppercase mb-2">How it works</h5>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Toggle between <strong>Expansion</strong> to grow your canvas and <strong>AI Editing</strong> to modify content via text prompts. 
                  Gemini 2.5 Flash Image ensures style consistency across all generations.
                </p>
              </div>
            </aside>
          </div>
        )}
      </main>

      <footer className="mt-12 py-8 text-center text-gray-300 text-xs">
        <p>Powered by Nano Banana &bull; Gemini 2.5 Flash Image Engine</p>
      </footer>
    </div>
  );
};

export default App;
