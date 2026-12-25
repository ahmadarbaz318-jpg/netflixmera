import { useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';

interface VoiceSearchButtonProps {
  onTranscript: (text: string) => void;
  className?: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

export function VoiceSearchButton({
  onTranscript,
  className = '',
}: VoiceSearchButtonProps) {
  const [isListening, setIsListening] = useState(false);
  const [unsupportedMsg, setUnsupportedMsg] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const handleToggle = () => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setUnsupportedMsg(true);
      window.setTimeout(() => setUnsupportedMsg(false), 2600);
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        if (transcript) {
          onTranscript(transcript.trim());
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <button
        type="button"
        onClick={handleToggle}
        aria-label={isListening ? 'Stop voice search' : 'Search by voice'}
        title={isListening ? 'Listening... tap to stop' : 'Voice Search'}
        className={`h-7 w-7 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
          isListening
            ? 'bg-[var(--accent-primary)] text-white shadow-[0_0_12px_var(--accent-glow)]'
            : 'text-[#9CA3AF] hover:text-white'
        }`}
      >
        {isListening ? (
          <MicOff className="h-3.5 w-3.5" />
        ) : (
          <Mic className="h-3.5 w-3.5" />
        )}
      </button>

      {unsupportedMsg && (
        <div
          role="status"
          className="absolute right-0 top-9 z-30 whitespace-nowrap rounded-lg bg-[#141418] border border-white/15 px-2.5 py-1.5 text-[11px] text-zinc-200 shadow-xl"
        >
          Voice search unavailable in this browser
        </div>
      )}
    </div>
  );
}
