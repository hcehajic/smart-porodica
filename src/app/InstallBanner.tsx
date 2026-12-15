import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Icon } from '../ui/Icon';
import { g3 } from '../ui/tone';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'smart-porodica:install-dismissed';

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/**
 * Nudi instalaciju na početni ekran.
 * Android/Chrome: pravo dugme "Instaliraj". iPhone: kratko uputstvo (Podijeli → Dodaj na početni ekran),
 * jer bez toga na iPhoneu ne rade notifikacije.
 */
export function InstallBanner() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [show, setShow] = useState(false);
  const ios = isIos();

  useEffect(() => {
    if (isStandalone() || localStorage.getItem(DISMISS_KEY)) return;
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      setShow(true);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    if (ios) setShow(true);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, [ios]);

  const close = () => {
    localStorage.setItem(DISMISS_KEY, '1');
    setShow(false);
  };

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 26 }}
          role="dialog"
          aria-label="Instaliraj aplikaciju"
          className="card-3d fixed inset-x-3 bottom-[calc(100px+env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-[456px] items-center gap-3 p-3.5"
        >
          <span className={`${g3('indigo')} flex size-11 shrink-0 items-center justify-center rounded-[14px] text-white`}>
            <Icon name="download" stroke={2.2} />
          </span>
          <div className="flex-1 text-[13px]">
            <div className="text-[15px] font-extrabold">Instaliraj na telefon</div>
            {ios ? (
              <span className="text-muted">
                U Safariju dodirni <b>Podijeli</b>, pa <b>Dodaj na početni ekran</b>. Tek tada rade obavijesti.
              </span>
            ) : (
              <span className="text-muted">Otvara se kao prava aplikacija i radi bez interneta.</span>
            )}
          </div>
          {deferred && (
            <button
              onClick={async () => {
                await deferred.prompt();
                await deferred.userChoice;
                close();
              }}
              className={`${g3('indigo')} press h-10 rounded-xl border-0 px-3 text-[13px] font-extrabold text-white`}
            >
              Instaliraj
            </button>
          )}
          <button aria-label="Zatvori" onClick={close} className="flex size-10 items-center justify-center border-0 bg-transparent text-muted">
            <Icon name="close" size={20} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
