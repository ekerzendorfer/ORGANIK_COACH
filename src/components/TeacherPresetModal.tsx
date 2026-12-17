import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  QrCode,
  SlidersHorizontal,
  Smartphone,
  X,
} from 'lucide-react';
import { hapticTap } from '../utils/haptics';
import type {
  LevelId,
  OrganicFocusFilter,
  OrganicPracticeMode,
  TeacherPreset,
} from '../types/organic';

interface TeacherPresetModalProps {
  currentPreset: TeacherPreset;
  canInstall: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstall: () => Promise<boolean>;
  onApply: (preset: TeacherPreset) => void;
  onClose: () => void;
}

const MODES: { id: OrganicPracticeMode; label: string }[] = [
  { id: 'mixed', label: 'Misch-Modus' },
  { id: 'groups', label: 'Gruppen-Radar' },
  { id: 'chain', label: 'Ketten-Trace' },
  { id: 'iupac', label: 'IUPAC-Baukasten' },
  { id: 'expert', label: 'Fehler · Iso · CIP' },
];

const FOCUSES: { id: OrganicFocusFilter; label: string }[] = [
  { id: 'all', label: 'Alle Themen' },
  { id: 'rings', label: 'Ringe & Aromaten' },
  { id: 'biochem', label: 'Biochemie' },
  { id: 'isomerism', label: 'Isomerie & E/Z' },
  { id: 'chiral', label: 'Chiralität & CIP' },
];

export const TeacherPresetModal: React.FC<TeacherPresetModalProps> = ({
  currentPreset,
  canInstall,
  isInstalled,
  isIOS,
  onInstall,
  onApply,
  onClose,
}) => {
  const [level, setLevel] = useState<LevelId>(currentPreset.level);
  const [practiceMode, setPracticeMode] = useState<OrganicPracticeMode>(
    currentPreset.practiceMode
  );
  const [focus, setFocus] = useState<OrganicFocusFilter>(currentPreset.focus);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const shareUrl = useMemo(() => {
    const url = new URL(window.location.href);
    url.search = '';
    url.searchParams.set('level', String(level));
    url.searchParams.set('mode', practiceMode);
    if (focus !== 'all') url.searchParams.set('focus', focus);
    return url.toString();
  }, [level, practiceMode, focus]);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(shareUrl, {
      width: 220,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((dataUrl) => {
        if (active) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [shareUrl]);

  const handleCopy = async () => {
    hapticTap();
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[88dvh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-4 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Lehrkraft-Preset & QR-Code
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Schließen"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Level */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Kompetenzstufe
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {([1, 2, 3] as LevelId[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  hapticTap();
                  setLevel(lvl);
                }}
                className={`min-h-[38px] rounded-xl border text-xs font-extrabold cursor-pointer ${
                  level === lvl
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                Stufe {lvl}
              </button>
            ))}
          </div>
        </div>

        {/* Practice Mode */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Trainingsmodus
          </div>
          <div className="flex flex-wrap gap-1.5">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  hapticTap();
                  setPracticeMode(m.id);
                }}
                className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                  practiceMode === m.id
                    ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-200'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Thematic Focus */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Themen-Fokus
          </div>
          <div className="flex flex-wrap gap-1.5">
            {FOCUSES.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  hapticTap();
                  setFocus(f.id);
                }}
                className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                  focus === f.id
                    ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-200'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Offline QR Code */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3 flex flex-col items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
            <QrCode className="w-3.5 h-3.5 text-indigo-500" />
            <span>QR-Code für Beamer / Arbeitsblatt (100 % offline)</span>
          </div>
          {qrDataUrl && (
            <div className="p-2 rounded-xl bg-white shadow-xs">
              <img
                src={qrDataUrl}
                alt="QR-Code für Lehrkraft-Preset"
                className="w-40 h-40 block"
              />
            </div>
          )}
          <div className="w-full flex gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="flex-1 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-teal-600" />
                  <span>Link kopiert!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Link kopieren</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                hapticTap();
                onApply({ level, practiceMode, focus });
              }}
              className="flex-1 min-h-[40px] rounded-xl bg-indigo-600 text-white text-xs font-extrabold cursor-pointer"
            >
              Jetzt anwenden
            </button>
          </div>
        </div>

        {/* PWA Install section */}
        {!isInstalled && (canInstall || isIOS) && (
          <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-950/30 p-3 space-y-2">
            <div className="flex items-center gap-2 text-xs font-extrabold text-indigo-900 dark:text-indigo-200">
              <Smartphone className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Als Offline-App (PWA) installieren</span>
            </div>
            {canInstall ? (
              <button
                type="button"
                onClick={async () => {
                  hapticTap();
                  await onInstall();
                }}
                className="w-full min-h-[40px] rounded-xl bg-indigo-600 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Auf Startbildschirm installieren</span>
              </button>
            ) : (
              <p className="text-[11px] text-indigo-800 dark:text-indigo-300 leading-snug">
                Auf iOS/Safari: Unten auf <strong>Teilen</strong> tippen und{' '}
                <strong>„Zum Home-Bildschirm“</strong> wählen.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
