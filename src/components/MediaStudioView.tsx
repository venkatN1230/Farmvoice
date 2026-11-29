import {
  AlertTriangle,
  ArrowLeft,
  Download,
  Film,
  Image as ImageIcon,
  Sparkles,
  Upload,
  Wand2,
} from 'lucide-react';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { useFirebase } from '../contexts/FirebaseContext';
import { logStudioAssetToFirestore, subscribeUserStudioAssets } from '../lib/firebase';
import type { StudioAssetRecord } from '../types';

type StudioTab = 'image' | 'video';

async function fileToBase64(file: File): Promise<{ base64: string; mimeType: string; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('Invalid image file.'));
        return;
      }
      resolve({
        base64: dataUrl.slice(commaIdx + 1),
        mimeType: file.type || 'image/png',
        dataUrl,
      });
    };
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.readAsDataURL(file);
  });
}

export function MediaStudioView({ onBackHome }: { onBackHome: () => void }) {
  const { user, authReady } = useFirebase();
  const [tab, setTab] = useState<StudioTab>('image');

  // Image Creation / Editing State (gemini-nano-banana-2.1)
  const [imagePrompt, setImagePrompt] = useState(
    'An Indian green agricultural tractor irrigating lush paddy fields at golden sunrise, clean documentary photograph',
  );
  const [imageAspect, setImageAspect] = useState<'1:1' | '16:9' | '9:16' | '4:3'>('16:9');
  const [imageSize, setImageSize] = useState<'1K' | '2K'>('1K');
  const [editSource, setEditSource] = useState<{
    base64: string;
    mimeType: string;
    previewUrl: string;
    fileName: string;
  } | null>(null);
  const [imageBusy, setImageBusy] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [generatedCaption, setGeneratedCaption] = useState<string | null>(null);

  // Image-to-Video Animation State (gemini-omni-1.2-flash)
  const [videoSource, setVideoSource] = useState<{
    base64: string;
    mimeType: string;
    previewUrl: string;
    fileName: string;
  } | null>(null);
  const [videoPrompt, setVideoPrompt] = useState(
    'Gentle morning breeze ripples across the green rice field while clear water sprays steadily from the irrigation pump.',
  );
  const [videoAspect, setVideoAspect] = useState<'16:9' | '9:16'>('16:9');
  const [videoDuration, setVideoDuration] = useState<'5s' | '10s'>('5s');
  const [videoBusy, setVideoBusy] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);

  const [history, setHistory] = useState<StudioAssetRecord[]>([]);

  useEffect(() => {
    if (!authReady || !user) {
      setHistory([]);
      return;
    }
    const unsub = subscribeUserStudioAssets(
      user.uid,
      (items) => setHistory(items),
      () => {},
    );
    return () => unsub();
  }, [authReady, user]);

  const handleUploadForImageEdit = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const encoded = await fileToBase64(file);
      setEditSource({
        base64: encoded.base64,
        mimeType: encoded.mimeType,
        previewUrl: encoded.dataUrl,
        fileName: file.name,
      });
      setImageError(null);
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Unable to load image.');
    }
  };

  const handleUploadForVideo = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const encoded = await fileToBase64(file);
      setVideoSource({
        base64: encoded.base64,
        mimeType: encoded.mimeType,
        previewUrl: encoded.dataUrl,
        fileName: file.name,
      });
      setVideoError(null);
    } catch (err) {
      setVideoError(err instanceof Error ? err.message : 'Unable to load image.');
    }
  };

  const handleUseGeneratedAsVideoStart = () => {
    if (!generatedImageUrl) return;
    const commaIdx = generatedImageUrl.indexOf(',');
    if (commaIdx === -1) return;
    const header = generatedImageUrl.slice(0, commaIdx);
    const mimeMatch = header.match(/data:([^;]+);base64/);
    setVideoSource({
      base64: generatedImageUrl.slice(commaIdx + 1),
      mimeType: mimeMatch?.[1] || 'image/png',
      previewUrl: generatedImageUrl,
      fileName: 'generated-frame.png',
    });
    setTab('video');
  };

  const handleGenerateImage = async (e: FormEvent) => {
    e.preventDefault();
    if (!imagePrompt.trim() || imageBusy) return;
    setImageBusy(true);
    setImageError(null);
    setGeneratedCaption(null);

    try {
      const res = await fetch('/api/images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: imagePrompt.trim(),
          sourceImageBase64: editSource?.base64,
          sourceMimeType: editSource?.mimeType,
          aspectRatio: imageAspect,
          imageSize,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Image generation failed.');
      }
      const url = `data:${data.mimeType || 'image/png'};base64,${data.imageBase64}`;
      setGeneratedImageUrl(url);
      if (data.caption) setGeneratedCaption(data.caption);

      if (user?.emailVerified) {
        void logStudioAssetToFirestore({
          userId: user.uid,
          assetId: `img_${Date.now()}`,
          kind: 'image',
          prompt: imagePrompt.trim(),
          model: 'gemini-nano-banana-2.1',
          aspectRatio: imageAspect,
        }).catch(() => {});
      }
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Image generation failed.');
    } finally {
      setImageBusy(false);
    }
  };

  const handleAnimateVideo = async (e: FormEvent) => {
    e.preventDefault();
    if (!videoSource || !videoPrompt.trim() || videoBusy) return;
    setVideoBusy(true);
    setVideoError(null);

    try {
      const res = await fetch('/api/videos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: videoSource.base64,
          mimeType: videoSource.mimeType,
          prompt: videoPrompt.trim(),
          aspectRatio: videoAspect,
          duration: videoDuration,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Video animation failed.');
      }
      const url = `data:${data.mimeType || 'video/mp4'};base64,${data.videoBase64}`;
      setGeneratedVideoUrl(url);

      if (user?.emailVerified) {
        void logStudioAssetToFirestore({
          userId: user.uid,
          assetId: `vid_${Date.now()}`,
          kind: 'video',
          prompt: videoPrompt.trim(),
          model: 'gemini-omni-1.2-flash',
          aspectRatio: videoAspect,
        }).catch(() => {});
      }
    } catch (err) {
      setVideoError(err instanceof Error ? err.message : 'Video generation failed.');
    } finally {
      setVideoBusy(false);
    }
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="min-h-[42px] px-3 py-2 rounded-xl bg-white border border-[#DCE4D8] hover:border-[#1B5E3A] text-sm font-medium text-[#1A261E] flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back</span>
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1A261E]">
              FarmVisual Media Studio
            </h1>
            <p className="text-xs sm:text-sm text-[#526056]">
              Create or edit farm visuals (gemini-nano-banana-2.1) and animate photos into video (gemini-omni-1.2-flash)
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl bg-[#EEF3EC] p-1 border border-[#D4DDD0]">
          <button
            type="button"
            onClick={() => setTab('image')}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 transition-colors ${
              tab === 'image' ? 'bg-[#1B5E3A] text-white' : 'text-[#1A261E] hover:bg-white/70'
            }`}
          >
            <ImageIcon className="w-4 h-4" aria-hidden="true" />
            <span>Create & Edit Images</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('video')}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 transition-colors ${
              tab === 'video' ? 'bg-[#1B5E3A] text-white' : 'text-[#1A261E] hover:bg-white/70'
            }`}
          >
            <Film className="w-4 h-4" aria-hidden="true" />
            <span>Animate Image to Video</span>
          </button>
        </div>
      </div>

      {tab === 'image' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleGenerateImage}
            className="lg:col-span-5 bg-white rounded-2xl border border-[#DCE4D8] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#1A261E]">
                {editSource ? 'Edit Uploaded Image' : 'Create New Image'}
              </h2>
              <span className="text-xs text-[#526056]">gemini-nano-banana-2.1</span>
            </div>

            <div>
              <label htmlFor="image-prompt" className="block text-xs font-medium text-[#526056] mb-1.5">
                Prompt
              </label>
              <textarea
                id="image-prompt"
                rows={4}
                value={imagePrompt}
                onChange={(e) => setImagePrompt(e.target.value)}
                placeholder="Describe the agricultural machine, field scene, or edit instruction..."
                className="w-full rounded-xl bg-[#F7F8F5] border border-[#D4DDD0] p-3 text-sm text-[#1A261E] focus:outline-none focus:border-[#1B5E3A]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="image-aspect" className="block text-xs font-medium text-[#526056] mb-1">
                  Aspect Ratio
                </label>
                <select
                  id="image-aspect"
                  value={imageAspect}
                  onChange={(e) => setImageAspect(e.target.value as typeof imageAspect)}
                  className="w-full min-h-[40px] px-3 rounded-lg bg-[#F7F8F5] border border-[#D4DDD0] text-sm"
                >
                  <option value="1:1">1:1 Square</option>
                  <option value="16:9">16:9 Landscape</option>
                  <option value="9:16">9:16 Portrait</option>
                  <option value="4:3">4:3 Standard</option>
                </select>
              </div>
              <div>
                <label htmlFor="image-res" className="block text-xs font-medium text-[#526056] mb-1">
                  Resolution
                </label>
                <select
                  id="image-res"
                  value={imageSize}
                  onChange={(e) => setImageSize(e.target.value as typeof imageSize)}
                  className="w-full min-h-[40px] px-3 rounded-lg bg-[#F7F8F5] border border-[#D4DDD0] text-sm"
                >
                  <option value="1K">1K Standard</option>
                  <option value="2K">2K High Detail</option>
                </select>
              </div>
            </div>

            <div className="space-y-2 pt-1 border-t border-[#E6ECE4]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#526056]">
                  Optional: Upload Reference Photo to Edit
                </span>
                {editSource && (
                  <button
                    type="button"
                    onClick={() => setEditSource(null)}
                    className="text-xs text-[#B91C1C] hover:underline"
                  >
                    Clear photo
                  </button>
                )}
              </div>
              <label className="flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-dashed border-[#B7C7B2] bg-[#F7F8F5] hover:border-[#1B5E3A] cursor-pointer text-sm text-[#1A261E]">
                <Upload className="w-4 h-4 text-[#1B5E3A]" />
                <span className="truncate">
                  {editSource ? editSource.fileName : 'Choose photo to edit (optional)'}
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleUploadForImageEdit}
                  className="sr-only"
                />
              </label>
              {editSource && (
                <img
                  src={editSource.previewUrl}
                  alt="Reference upload preview"
                  className="w-full h-32 object-cover rounded-xl border border-[#DCE4D8]"
                />
              )}
            </div>

            <button
              type="submit"
              disabled={imageBusy || !imagePrompt.trim()}
              className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-[#1B5E3A] hover:bg-[#14482C] text-white font-semibold text-sm disabled:opacity-45 flex items-center justify-center gap-2"
            >
              <Wand2 className="w-4 h-4" />
              <span>{imageBusy ? 'Generating with Nano Banana 2.1...' : editSource ? 'Edit Image' : 'Generate Image'}</span>
            </button>
          </form>

          <section className="lg:col-span-7 bg-white rounded-2xl border border-[#DCE4D8] p-5 space-y-4 min-h-[420px] flex flex-col">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#1A261E]">Generated Image Output</h2>
              {generatedImageUrl && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleUseGeneratedAsVideoStart}
                    className="px-3 py-1.5 rounded-lg bg-[#EEF3EC] text-[#14482C] text-xs font-medium hover:bg-[#DCE8D9] flex items-center gap-1"
                  >
                    <Film className="w-3.5 h-3.5" />
                    <span>Animate in Video Tab</span>
                  </button>
                  <a
                    href={generatedImageUrl}
                    download="farmvoice-visual.png"
                    className="px-3 py-1.5 rounded-lg bg-[#1B5E3A] text-white text-xs font-medium hover:bg-[#14482C] flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </a>
                </div>
              )}
            </div>

            {imageError && (
              <div
                role="alert"
                className="rounded-xl bg-[#FEF3C7] border border-[#FDE68A] p-3.5 text-sm text-[#78350F] flex items-start gap-2.5"
              >
                <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                <span>{imageError}</span>
              </div>
            )}

            <div className="flex-1 rounded-2xl bg-[#F7F8F5] border border-[#E2E8DF] flex items-center justify-center overflow-hidden p-3 min-h-[320px]">
              {generatedImageUrl ? (
                <img
                  src={generatedImageUrl}
                  alt="Generated agricultural visual"
                  className="max-h-[420px] w-auto rounded-xl object-contain"
                />
              ) : (
                <div className="text-center space-y-2 max-w-sm">
                  <Sparkles className="w-8 h-8 text-[#1B5E3A] mx-auto" />
                  <p className="text-sm font-medium text-[#1A261E]">
                    Enter a prompt or upload a photo to edit
                  </p>
                  <p className="text-xs text-[#526056]">
                    Uses gemini-nano-banana-2.1 via the server-side Interactions API.
                  </p>
                </div>
              )}
            </div>
            {generatedCaption && (
              <p className="text-xs text-[#526056]">{generatedCaption}</p>
            )}
          </section>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAnimateVideo}
            className="lg:col-span-5 bg-white rounded-2xl border border-[#DCE4D8] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#1A261E]">Animate Photo to Video</h2>
              <span className="text-xs text-[#526056]">gemini-omni-1.2-flash</span>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-[#526056]">
                1. Starting Frame Photo (Required)
              </label>
              <label className="flex items-center justify-center gap-2 min-h-[48px] px-4 py-2 rounded-xl border border-dashed border-[#B7C7B2] bg-[#F7F8F5] hover:border-[#1B5E3A] cursor-pointer text-sm text-[#1A261E]">
                <Upload className="w-4 h-4 text-[#1B5E3A]" />
                <span className="truncate">
                  {videoSource ? videoSource.fileName : 'Upload photo (PNG / JPG / WebP)'}
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleUploadForVideo}
                  className="sr-only"
                />
              </label>
              {videoSource && (
                <img
                  src={videoSource.previewUrl}
                  alt="Video starting frame"
                  className="w-full h-36 object-cover rounded-xl border border-[#DCE4D8]"
                />
              )}
            </div>

            <div>
              <label htmlFor="video-prompt" className="block text-xs font-medium text-[#526056] mb-1.5">
                2. Motion Prompt
              </label>
              <textarea
                id="video-prompt"
                rows={3}
                value={videoPrompt}
                onChange={(e) => setVideoPrompt(e.target.value)}
                className="w-full rounded-xl bg-[#F7F8F5] border border-[#D4DDD0] p-3 text-sm text-[#1A261E] focus:outline-none focus:border-[#1B5E3A]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="video-aspect" className="block text-xs font-medium text-[#526056] mb-1">
                  Aspect Ratio
                </label>
                <select
                  id="video-aspect"
                  value={videoAspect}
                  onChange={(e) => setVideoAspect(e.target.value as '16:9' | '9:16')}
                  className="w-full min-h-[40px] px-3 rounded-lg bg-[#F7F8F5] border border-[#D4DDD0] text-sm"
                >
                  <option value="16:9">16:9 Widescreen</option>
                  <option value="9:16">9:16 Vertical</option>
                </select>
              </div>
              <div>
                <label htmlFor="video-duration" className="block text-xs font-medium text-[#526056] mb-1">
                  Clip Duration
                </label>
                <select
                  id="video-duration"
                  value={videoDuration}
                  onChange={(e) => setVideoDuration(e.target.value as '5s' | '10s')}
                  className="w-full min-h-[40px] px-3 rounded-lg bg-[#F7F8F5] border border-[#D4DDD0] text-sm"
                >
                  <option value="5s">5 Seconds</option>
                  <option value="10s">10 Seconds</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={videoBusy || !videoSource || !videoPrompt.trim()}
              className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-[#1B5E3A] hover:bg-[#14482C] text-white font-semibold text-sm disabled:opacity-45 flex items-center justify-center gap-2"
            >
              <Film className="w-4 h-4" />
              <span>{videoBusy ? 'Animating with Omni 1.2 Flash...' : 'Generate Video'}</span>
            </button>
          </form>

          <section className="lg:col-span-7 bg-white rounded-2xl border border-[#DCE4D8] p-5 space-y-4 min-h-[420px] flex flex-col">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#1A261E]">Animated Video Output</h2>
              {generatedVideoUrl && (
                <a
                  href={generatedVideoUrl}
                  download="farmvoice-animation.mp4"
                  className="px-3 py-1.5 rounded-lg bg-[#1B5E3A] text-white text-xs font-medium hover:bg-[#14482C] flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download MP4</span>
                </a>
              )}
            </div>

            {videoError && (
              <div
                role="alert"
                className="rounded-xl bg-[#FEF3C7] border border-[#FDE68A] p-3.5 text-sm text-[#78350F] flex items-start gap-2.5"
              >
                <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                <span>{videoError}</span>
              </div>
            )}

            <div className="flex-1 rounded-2xl bg-[#F7F8F5] border border-[#E2E8DF] flex items-center justify-center overflow-hidden p-3 min-h-[320px]">
              {generatedVideoUrl ? (
                <video
                  src={generatedVideoUrl}
                  controls
                  playsInline
                  className="max-h-[420px] w-full rounded-xl bg-black"
                />
              ) : (
                <div className="text-center space-y-2 max-w-sm">
                  <Film className="w-8 h-8 text-[#1B5E3A] mx-auto" />
                  <p className="text-sm font-medium text-[#1A261E]">
                    Upload a farm photo and describe its motion
                  </p>
                  <p className="text-xs text-[#526056]">
                    Generates {videoAspect} video clips with gemini-omni-1.2-flash.
                  </p>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {user && history.length > 0 && (
        <section className="bg-white rounded-2xl border border-[#DCE4D8] p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[#1A261E]">
            Recent Studio Generations (Synced to Firestore)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {history.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-xl bg-[#F7F8F5] border border-[#E2E8DF] space-y-1"
              >
                <div className="flex items-center justify-between text-xs font-medium text-[#1B5E3A]">
                  <span>{item.kind === 'video' ? 'Video' : 'Image'}</span>
                  <span className="text-[#526056]">{item.aspectRatio}</span>
                </div>
                <p className="text-xs text-[#1A261E] line-clamp-2">{item.prompt}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
