import { useAudioRecorder } from '../hooks/useAudioRecorder';

/**
 * Overlay de gravação de áudio.
 * Exibe o botão gravar/parar com timer, e chama onFinish com o resultado.
 */
export default function RecordingOverlay({ onFinish, onCancel }) {
  const { isRecording, duration, error, startRecording, stopRecording } = useAudioRecorder();

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
    const secs = (seconds % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  const handleStart = () => {
    startRecording((result) => {
      onFinish?.(result);
    });
  };

  return (
    <div className="overlay-backdrop" onClick={!isRecording ? onCancel : undefined}>
      <div className="overlay-content" onClick={(e) => e.stopPropagation()}>
        {/* Anel animado */}
        <div className={`record-ring ${isRecording ? 'ring-active' : ''}`}>
          <div className={`record-btn-large ${isRecording ? 'btn-recording' : ''}`}
            onClick={isRecording ? stopRecording : handleStart}
            role="button"
            tabIndex={0}
            id="btn-record-toggle"
          >
            {isRecording ? (
              <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="6" width="12" height="12" rx="2" />
              </svg>
            ) : (
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" y1="19" x2="12" y2="23" />
                <line x1="8" y1="23" x2="16" y2="23" />
              </svg>
            )}
          </div>
        </div>

        {/* Timer */}
        <div className="record-timer">
          {isRecording && <span className="rec-indicator">● REC</span>}
          <span className="timer-value">{formatDuration(duration)}</span>
        </div>

        {/* Ondas */}
        {isRecording && (
          <div className="wave-container">
            <div className="wave-bar"></div>
            <div className="wave-bar"></div>
            <div className="wave-bar"></div>
            <div className="wave-bar"></div>
            <div className="wave-bar"></div>
            <div className="wave-bar"></div>
            <div className="wave-bar"></div>
            <div className="wave-bar"></div>
            <div className="wave-bar"></div>
          </div>
        )}

        {/* Instrução */}
        <p className="record-hint">
          {isRecording ? 'Toque para parar' : 'Toque para gravar'}
        </p>

        {/* Erro */}
        {error && (
          <div className="error-message">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
            {error}
          </div>
        )}

        {/* Cancelar */}
        {!isRecording && (
          <button className="btn btn-ghost btn-cancel" onClick={onCancel} id="btn-cancel-recording">
            Cancelar
          </button>
        )}
      </div>
    </div>
  );
}
