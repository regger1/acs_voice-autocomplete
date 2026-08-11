/**
 * Componente que exibe um item de gravação salva.
 * Mostra player de áudio, duração, data/hora e endereço da localização.
 */
export default function RecordingItem({ recording, index, onDelete, onSend, isSending }) {
  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
    const secs = (seconds % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  const formatDate = (date) => {
    return date.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getAddressLine = (loc) => {
    if (!loc) return null;
    if (!loc.address) return `${loc.latitude.toFixed(5)}, ${loc.longitude.toFixed(5)}`;

    const { street, houseNumber, neighbourhood, city } = loc.address;
    const parts = [];

    if (street) {
      parts.push(houseNumber ? `${street}, ${houseNumber}` : street);
    }
    if (neighbourhood) parts.push(neighbourhood);
    if (city) parts.push(city);

    return parts.length > 0 ? parts.join(' — ') : loc.address.displayName;
  };

  return (
    <div className="recording-item" id={`recording-${index}`}>
      <div className="recording-item-header">
        <div className="recording-number">
          <span>{String(index + 1).padStart(2, '0')}</span>
        </div>
        <div className="recording-meta">
          <span className="recording-date">{formatDate(recording.createdAt)}</span>
          <span className="recording-duration">{formatDuration(recording.duration)}</span>
        </div>
        <button
          className="btn-icon btn-delete"
          onClick={() => onDelete?.(recording.id)}
          title="Excluir gravação"
          id={`btn-delete-${index}`}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          </svg>
        </button>
      </div>

      {/* Player */}
      <audio controls src={recording.audioURL} className="audio-player" id={`audio-player-${index}`} />

      {/* Localização */}
      {recording.location && (
        <div className="recording-location">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          <span className="location-text">{getAddressLine(recording.location)}</span>
        </div>
      )}

      {recording.locationLoading && (
        <div className="recording-location location-loading">
          <div className="spinner-sm"></div>
          <span className="location-text">Obtendo localização...</span>
        </div>
      )}

      {recording.locationError && (
        <div className="recording-location location-error">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" />
            <line x1="9" y1="9" x2="15" y2="15" />
          </svg>
          <span className="location-text">Localização indisponível</span>
        </div>
      )}

      {/* Botão de envio para webhook */}
      <div className="recording-actions">
        <button
          className={`btn btn-send ${recording.sent ? 'btn-sent' : ''}`}
          onClick={() => onSend?.(recording)}
          disabled={isSending || recording.sent || recording.locationLoading}
          id={`btn-send-${index}`}
        >
          {isSending ? (
            <>
              <div className="spinner-sm spinner-white"></div>
              Enviando...
            </>
          ) : recording.sent ? (
            <>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              Enviado
            </>
          ) : (
            <>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
              Enviar
            </>
          )}
        </button>
      </div>
    </div>
  );
}
