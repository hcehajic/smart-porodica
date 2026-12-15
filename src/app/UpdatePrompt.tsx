import { useRegisterSW } from 'virtual:pwa-register/react';
import { g3 } from '../ui/tone';

/** Kad izađe nova verzija, ponudi osvježavanje (service worker čeka korisnika). */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;
  return (
    <div
      role="status"
      className="card-3d fixed inset-x-3 bottom-[calc(100px+env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-[456px] items-center gap-3 p-3.5 text-sm font-semibold"
    >
      <span className="flex-1">Nova verzija je spremna.</span>
      <button onClick={() => setNeedRefresh(false)} className="h-10 border-0 bg-transparent px-2 font-bold text-muted">
        Kasnije
      </button>
      <button
        onClick={() => updateServiceWorker(true)}
        className={`${g3('mint')} press h-10 rounded-xl border-0 px-3 font-extrabold text-white`}
      >
        Osvježi
      </button>
    </div>
  );
}
