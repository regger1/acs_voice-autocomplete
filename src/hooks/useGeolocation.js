/**
 * Hook customizado para captura de geolocalização com geocodificação reversa.
 * Obtém coordenadas e converte para endereço legível (rua, bairro, cidade)
 * usando a API Nominatim do OpenStreetMap.
 */

export async function captureLocationWithAddress() {
  if (!navigator.geolocation) {
    throw new Error('Geolocalização não é suportada pelo seu navegador.');
  }

  // 1. Obter coordenadas
  const position = await new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0,
    });
  });

  const { latitude, longitude, accuracy } = position.coords;

  // 2. Geocodificação reversa via Nominatim (OpenStreetMap)
  let address = null;
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&addressdetails=1&accept-language=pt-BR`,
      {
        headers: {
          'User-Agent': 'ACS-AudioCaptureSystem/1.0',
        },
      }
    );

    if (res.ok) {
      const data = await res.json();
      const addr = data.address || {};
      address = {
        street: addr.road || addr.pedestrian || addr.footway || addr.street || null,
        houseNumber: addr.house_number || null,
        neighbourhood: addr.suburb || addr.neighbourhood || addr.quarter || addr.district || null,
        city: addr.city || addr.town || addr.village || addr.municipality || null,
        state: addr.state || null,
        postcode: addr.postcode || null,
        displayName: data.display_name || null,
      };
    }
  } catch {
    // Falha na geocodificação reversa — silenciosa, coordenadas ainda são válidas
    console.warn('Geocodificação reversa falhou, usando apenas coordenadas.');
  }

  return {
    latitude,
    longitude,
    accuracy,
    address,
    timestamp: new Date(),
  };
}
