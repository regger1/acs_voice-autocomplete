import { useState, useCallback } from 'react';
import RecordingOverlay from './components/AudioRecorder';
import RecordingItem from './components/RecordingItem';
import { captureLocationWithAddress } from './hooks/useGeolocation';
import './App.css';

/** URL do webhook — substitua pelo endpoint real do n8n */
const WEBHOOK_URL = 'https://carlosedmonteiro.app.n8n.cloud/webhook-test/389ae4c5-a324-442c-b815-a9b3a6d75f72';

/**
 * App principal — Lista de gravações de áudio com localização.
 * Fluxo: usuário clica "+" → grava áudio → ao parar, localização é capturada
 * automaticamente e a gravação é salva na lista.
 */
function App() {
  const [recordings, setRecordings] = useState([]);
  const [showRecorder, setShowRecorder] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [sendingIds, setSendingIds] = useState(new Set());

  const handleRecordingFinish = useCallback(async ({ blob, url, duration }) => {
    const id = Date.now();

    // Adicionar gravação à lista imediatamente (com loading de localização)
    const newRecording = {
      id,
      audioBlob: blob,
      audioURL: url,
      duration,
      createdAt: new Date(),
      location: null,
      locationLoading: true,
      locationError: false,
      sent: false,
    };

    setRecordings((prev) => [newRecording, ...prev]);
    setShowRecorder(false);
    setProcessing(true);

    // Capturar localização + geocodificação reversa
    try {
      const location = await captureLocationWithAddress();
      setRecordings((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, location, locationLoading: false } : r
        )
      );
    } catch (err) {
      console.error('Erro ao capturar localização:', err);
      setRecordings((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, locationLoading: false, locationError: true } : r
        )
      );
    } finally {
      setProcessing(false);
    }
  }, []);

  const handleDelete = useCallback((id) => {
    setRecordings((prev) => {
      const recording = prev.find((r) => r.id === id);
      if (recording?.audioURL) {
        URL.revokeObjectURL(recording.audioURL);
      }
      return prev.filter((r) => r.id !== id);
    });
  }, []);

  /**
   * Envia a gravação (áudio + coordenadas) para o webhook via FormData.
   *
   * ATENÇÃO — "Failed to fetch" pode ter duas causas:
   *  1. webhook-test inativo: o workflow no n8n precisa estar em modo de escuta
   *     (clique em "Listen for Test Event" no editor antes de enviar).
   *  2. CORS: o navegador bloqueia requisições cross-origin de localhost.
   *     Em produção (app em HTTPS no mesmo domínio ou com CORS liberado no n8n) isso não ocorre.
   */
  const enviarParaWebhook = useCallback(async (recording) => {
    // Evitar envio duplicado
    if (sendingIds.has(recording.id)) return;

    setSendingIds((prev) => new Set(prev).add(recording.id));

    try {
      const formData = new FormData();

      // Append do arquivo de áudio
      formData.append('audio', recording.audioBlob, 'gravacao.webm');

      // Append das coordenadas como strings
      const lat = recording.location?.latitude?.toString() ?? '';
      const lng = recording.location?.longitude?.toString() ?? '';
      formData.append('latitude', lat);
      formData.append('longitude', lng);

      // Append de endereço formatado (opcional — útil para o n8n)
      if (recording.location?.address) {
        const addr = recording.location.address;
        const enderecoFormatado = [
          addr.street,
          addr.houseNumber,
          addr.neighbourhood,
          addr.city,
        ].filter(Boolean).join(', ');
        formData.append('endereco', enderecoFormatado);
      }

      // Tentativa de fetch — "Failed to fetch" é capturado separadamente
      let response;
      try {
        response = await fetch(WEBHOOK_URL, {
          method: 'POST',
          body: formData,
          credentials: 'omit', // Evita envio de cookies cross-origin
        });
      } catch (networkErr) {
        // TypeError = falha de rede (CORS, servidor offline, URL inválida)
        console.error('❌ Erro de rede:', networkErr);

        const isWebhookTest = WEBHOOK_URL.includes('webhook-test');
        const dica = isWebhookTest
          ? '\n\n💡 Dica: você está usando um endpoint "webhook-test". Abra o n8n, vá no workflow e clique em "Listen for Test Event" antes de enviar.'
          : '\n\n💡 Dica: verifique se o workflow está ativo e se o n8n permite CORS para esta origem.';

        alert(`Não foi possível conectar ao webhook.\n\nErro: ${networkErr.message}${dica}`);
        return;
      }

      if (!response.ok) {
        const texto = await response.text().catch(() => '');
        throw new Error(
          `Servidor respondeu com status ${response.status}${texto ? `\n${texto}` : ''}`
        );
      }

      // Sucesso — marcar como enviado
      setRecordings((prev) =>
        prev.map((r) =>
          r.id === recording.id ? { ...r, sent: true } : r
        )
      );

      console.log(`✅ Gravação ${recording.id} enviada com sucesso.`);
      alert('Gravação enviada com sucesso!');
    } catch (err) {
      console.error(`❌ Erro ao enviar gravação ${recording.id}:`, err);
      alert(`Erro ao enviar: ${err.message}`);
    } finally {
      setSendingIds((prev) => {
        const next = new Set(prev);
        next.delete(recording.id);
        return next;
      });
    }
  }, [sendingIds]);

  return (
    <div className="app">
      {/* Background */}
      <div className="bg-decoration">
        <div className="bg-orb bg-orb-1"></div>
        <div className="bg-orb bg-orb-2"></div>
      </div>

      {/* Header */}
      <header className="app-header">
        <div className="header-content">
          <div className="logo-container">
            <div className="logo-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" y1="19" x2="12" y2="23" />
                <line x1="8" y1="23" x2="16" y2="23" />
              </svg>
            </div>
            <div>
              <h1 className="app-title">ACS</h1>
              <p className="app-subtitle">Audio Capture System</p>
            </div>
          </div>
          <div className="recording-count">
            <span className="count-number">{recordings.length}</span>
            <span className="count-label">{recordings.length === 1 ? 'gravação' : 'gravações'}</span>
          </div>
        </div>
      </header>

      {/* Lista de gravações */}
      <main className="app-main">
        {recordings.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" y1="19" x2="12" y2="23" />
                <line x1="8" y1="23" x2="16" y2="23" />
              </svg>
            </div>
            <h2 className="empty-title">Nenhuma gravação</h2>
            <p className="empty-text">
              Toque no botão <strong>+</strong> para gravar seu primeiro áudio.
              <br />
              A localização será salva automaticamente.
            </p>
          </div>
        ) : (
          <div className="recordings-list">
            {recordings.map((recording, i) => (
              <RecordingItem
                key={recording.id}
                recording={recording}
                index={i}
                onDelete={handleDelete}
                onSend={enviarParaWebhook}
                isSending={sendingIds.has(recording.id)}
              />
            ))}
          </div>
        )}
      </main>

      {/* FAB — Botão de nova gravação */}
      {!showRecorder && (
        <button
          className="fab"
          onClick={() => setShowRecorder(true)}
          disabled={processing}
          id="btn-new-recording"
          title="Nova gravação"
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
      )}

      {/* Overlay de gravação */}
      {showRecorder && (
        <RecordingOverlay
          onFinish={handleRecordingFinish}
          onCancel={() => setShowRecorder(false)}
        />
      )}
    </div>
  );
}

export default App;
