import { useEffect, useRef, useState } from 'react';
import { Camera, MapPin, X } from 'lucide-react';

export interface FieldPhoto {
  name: string;
  capturedAt: string;
  latitude: number;
  longitude: number;
  data: string;
}

interface Props {
  certificateId: string;
  village: string;
  mandal: string;
  onCapture: (photo: FieldPhoto) => void;
  onClose: () => void;
}

function getCoordinates(): Promise<{ latitude: number; longitude: number }> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('GPS is unavailable in this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude }),
      (error) => reject(new Error(`Could not capture GPS location: ${error.message}`)),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 },
    );
  });
}

function stampImage(
  image: CanvasImageSource,
  width: number,
  height: number,
  details: { certificateId: string; village: string; mandal: string; capturedAt: string; latitude: number; longitude: number },
): string {
  const scale = Math.min(1, 720 / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Photo processing is unavailable in this browser.');
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const fontSize = Math.max(12, Math.min(22, Math.round(canvas.width / 38)));
  const lineHeight = fontSize + 7;
  const lines = [
    `FarmDrop Verified · ${details.certificateId}`,
    `Village / Mandal: ${details.village} / ${details.mandal}`,
    `GPS: ${details.latitude.toFixed(5)}, ${details.longitude.toFixed(5)}`,
    `Captured: ${new Date(details.capturedAt).toLocaleString('en-IN')}`,
  ];
  const bannerHeight = lineHeight * lines.length + 20;
  context.fillStyle = 'rgba(13, 52, 31, 0.9)';
  context.fillRect(0, canvas.height - bannerHeight, canvas.width, bannerHeight);
  context.fillStyle = '#fff';
  context.font = `600 ${fontSize}px Arial, sans-serif`;
  context.textBaseline = 'top';
  lines.forEach((line, index) => {
    context.fillText(line, 12, canvas.height - bannerHeight + 10 + index * lineHeight, canvas.width - 24);
  });
  return canvas.toDataURL('image/jpeg', 0.78);
}

export default function LiveFieldCamera({ certificateId, village, mandal, onCapture, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [gps, setGps] = useState<{ latitude: number; longitude: number } | null>(null);
  const [error, setError] = useState('');
  const [cameraAvailable, setCameraAvailable] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    void getCoordinates().then((coordinates) => {
      if (active) setGps(coordinates);
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Could not read GPS location.');
    });

    async function openCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraAvailable(false);
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
        if (!active) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        setCameraAvailable(true);
        if (videoRef.current) videoRef.current.srcObject = stream;
      } catch {
        if (active) setCameraAvailable(false);
      }
    }
    void openCamera();

    return () => {
      active = false;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (cameraAvailable && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraAvailable]);

  function savePhoto(image: CanvasImageSource, width: number, height: number, name: string) {
    if (!gps) {
      setError('Wait for a GPS fix before taking the field photo.');
      return;
    }
    setSaving(true);
    try {
      const capturedAt = new Date().toISOString();
      const data = stampImage(image, width, height, { certificateId, village, mandal, capturedAt, ...gps });
      onCapture({ name, capturedAt, ...gps, data });
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create the watermarked field photo.');
    } finally {
      setSaving(false);
    }
  }

  function takePhoto() {
    const video = videoRef.current;
    if (!video || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
      setError('Camera is still starting. Please try again.');
      return;
    }
    savePhoto(video, video.videoWidth, video.videoHeight, `field-${Date.now()}.jpg`);
  }

  async function processFallbackPhoto(file?: File) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Choose an image captured with the camera.');
      return;
    }
    const image = new Image();
    const imageUrl = URL.createObjectURL(file);
    image.onerror = () => {
      URL.revokeObjectURL(imageUrl);
      setError('The camera photo could not be decoded.');
    };
    image.onload = () => {
      URL.revokeObjectURL(imageUrl);
      savePhoto(image, image.naturalWidth, image.naturalHeight, file.name);
    };
    image.src = imageUrl;
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4">
      <section aria-label="Live field camera" aria-modal="true" className="w-full max-w-xl overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl" role="dialog">
        <header className="flex items-center justify-between bg-[#174b2b] px-5 py-4 text-white">
          <div><h2 className="font-extrabold">Capture live field photo</h2><p className="mt-0.5 text-xs text-green-100">Camera + high-accuracy GPS required</p></div>
          <button aria-label="Close camera" className="rounded-full p-2 hover:bg-white/10" onClick={onClose} type="button"><X className="h-5 w-5" /></button>
        </header>
        {cameraAvailable ? (
          <div className="relative bg-black">
            <video autoPlay className="max-h-[55dvh] min-h-64 w-full object-contain" muted playsInline ref={videoRef} />
            <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-black/60 px-3 py-2 text-xs font-semibold text-white">
              <MapPin className="h-4 w-4 shrink-0" />
              {gps ? `${gps.latitude.toFixed(5)}, ${gps.longitude.toFixed(5)}` : 'Finding high-accuracy GPS…'}
            </div>
          </div>
        ) : (
          <div className="p-6 text-center">
            <Camera className="mx-auto h-10 w-10 text-green-800" />
            <p className="mt-3 text-sm font-bold text-stone-800">Live camera is unavailable in this browser.</p>
            <p className="mt-1 text-xs text-stone-500">Use the device camera capture option. Gallery images are not accepted as live field proof.</p>
            <input accept="image/*" capture="environment" className="sr-only" onChange={(event) => void processFallbackPhoto(event.target.files?.[0])} ref={inputRef} type="file" />
            <button className="mt-4 rounded-xl bg-green-800 px-5 py-3 text-sm font-bold text-white" onClick={() => inputRef.current?.click()} type="button">Open device camera</button>
            {gps && <p className="mt-3 text-xs text-stone-500">GPS {gps.latitude.toFixed(5)}, {gps.longitude.toFixed(5)}</p>}
          </div>
        )}
        {error && <p className="mx-4 mt-3 rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-800" role="alert">{error}</p>}
        {cameraAvailable && <div className="flex gap-3 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button className="flex-1 rounded-xl border border-stone-200 px-4 py-3 text-sm font-bold text-stone-700" onClick={onClose} type="button">Cancel</button>
          <button className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-green-800 px-4 py-3 text-sm font-bold text-white disabled:opacity-50" disabled={!gps || saving} onClick={takePhoto} type="button"><Camera className="h-4 w-4" />{saving ? 'Saving…' : 'Capture photo'}</button>
        </div>}
      </section>
    </div>
  );
}
