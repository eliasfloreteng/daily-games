import { Suspense, lazy, useState, useRef, useEffect, useMemo } from 'react';
import { getVisibleIslands, resolveIslandName } from './data/islands';
import { loadPaperMode, loadShowExperimental, savePaperMode, saveShowExperimental } from './utils/settings';

// Requested right away, but without holding up the title and buttons.
const worldImport = import('./components/World');
const World = lazy(() => worldImport);

function Switch({ label, checked, onToggle }: { label: string; checked: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className="pointer-events-auto pl-2 pr-4 py-2 rounded-full bg-white/80 backdrop-blur shadow-md text-sm font-semibold text-slate-700 hover:bg-white transition-all cursor-pointer flex items-center gap-2.5"
    >
      <span
        aria-hidden="true"
        className={`w-9 h-5 p-0.5 rounded-full transition-colors ${checked ? 'bg-slate-800' : 'bg-slate-400'}`}
      >
        <span className={`block w-4 h-4 rounded-full bg-white transition-transform ${checked ? 'translate-x-4' : ''}`} />
      </span>
      {label}
    </button>
  );
}

export default function App() {
  const [paper, setPaper] = useState(loadPaperMode);
  const togglePaper = () => {
    setPaper(!paper);
    savePaperMode(!paper);
  };

  const [showExperimental, setShowExperimental] = useState(loadShowExperimental);
  const islands = useMemo(() => getVisibleIslands(showExperimental), [showExperimental]);
  const [islandName, setIslandName] = useState(islands[0].name);
  const islandIndex = islands.findIndex(island => island.name === islandName);

  const goBy = (step: number) =>
    setIslandName(islands[(islandIndex + step + islands.length) % islands.length].name);

  const toggleExperimental = () => {
    const next = !showExperimental;
    setShowExperimental(next);
    saveShowExperimental(next);
    // The current island may be about to disappear.
    setIslandName(resolveIslandName(islandName, getVisibleIslands(next)));
  };

  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pickerOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) setPickerOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPickerOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [pickerOpen]);

  return (
    <div className={`w-full h-screen ${paper ? 'bg-[#c3d0de]' : 'bg-[#e2e8f0]'} relative overflow-hidden select-none`} onDragStart={e => e.preventDefault()}>
      <Suspense fallback={null}>
        <World islands={islands} paper={paper} selected={islands[islandIndex]} onSelect={setIslandName} />
      </Suspense>
      <div className="absolute top-8 left-8 pointer-events-none z-10">
        <h1 className="text-4xl font-bold text-slate-800 tracking-tight drop-shadow-sm">Daily Games</h1>
        <p className="text-slate-600 mt-2 font-medium">Hover to interact, click to explore.</p>
        <div className="mt-4 flex flex-col items-start gap-2">
          <Switch label="Experimental games" checked={showExperimental} onToggle={toggleExperimental} />
          <Switch label="Paper mode" checked={paper} onToggle={togglePaper} />
        </div>
      </div>
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 flex items-center gap-3">
        <button
          onClick={() => goBy(-1)}
          className="w-10 h-10 rounded-full bg-white/80 backdrop-blur shadow-md flex items-center justify-center text-slate-700 hover:bg-white hover:scale-110 transition-all cursor-pointer"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M12 5L7 10L12 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
        <div ref={pickerRef} className="relative">
          <button
            onClick={() => setPickerOpen(o => !o)}
            aria-haspopup="listbox"
            aria-expanded={pickerOpen}
            className="px-4 py-2 rounded-full bg-white/80 backdrop-blur shadow-md text-sm font-semibold text-slate-700 select-none hover:bg-white transition-all cursor-pointer flex items-center gap-1.5"
          >
            {islandName}
            <svg width="12" height="12" viewBox="0 0 20 20" fill="none" className={`transition-transform ${pickerOpen ? 'rotate-180' : ''}`}><path d="M5 12L10 7L15 12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>
          {pickerOpen && (
            <ul
              role="listbox"
              className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 min-w-40 p-1.5 rounded-2xl bg-white/90 backdrop-blur shadow-lg"
            >
              {islands.map((island, i) => (
                <li key={island.name}>
                  <button
                    role="option"
                    aria-selected={i === islandIndex}
                    onClick={() => { setIslandName(island.name); setPickerOpen(false); }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                      i === islandIndex ? 'bg-slate-800 text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {island.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <button
          onClick={() => goBy(1)}
          className="w-10 h-10 rounded-full bg-white/80 backdrop-blur shadow-md flex items-center justify-center text-slate-700 hover:bg-white hover:scale-110 transition-all cursor-pointer"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M8 5L13 10L8 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
      </div>
    </div>
  );
}
