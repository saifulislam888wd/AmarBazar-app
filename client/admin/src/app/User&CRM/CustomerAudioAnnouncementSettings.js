'use client';

import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Save, Trash2, UploadCloud, Volume2 } from 'lucide-react';
import { managementAPI } from '../../services/apiService';

const emptySettings = { is_active: false, audios: [] };

const normalizeSettings = (body) => {
  const payload = body?.data?.data || body?.data || body || {};
  const audios = Array.isArray(payload.audios)
    ? [...payload.audios].sort((left, right) => (
      (Number(left.sort_order) || 0) - (Number(right.sort_order) || 0)
    ))
    : payload.audio_url
      ? [{ id: null, audio_url: payload.audio_url, audio_filename: payload.audio_filename || 'Customer audio', is_active: payload.is_active }]
      : [];
  return { ...emptySettings, ...payload, audios };
};

const getErrorMessage = (error, fallback = 'Could not save the audio announcement.') => (
  Object.values(error.response?.data?.errors || {}).flat().join(' ')
  || error.response?.data?.message
  || fallback
);

const CustomerAudioAnnouncementSettings = () => {
  const [settings, setSettings] = useState(emptySettings);
  const [audioFiles, setAudioFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadSettings = async () => {
    const response = await managementAPI.getCustomerAudioAnnouncement();
    setSettings(normalizeSettings(response.data));
  };

  useEffect(() => {
    let isCurrent = true;
    managementAPI.getCustomerAudioAnnouncement()
      .then(({ data }) => {
        if (isCurrent) setSettings(normalizeSettings(data));
      })
      .catch((requestError) => {
        if (isCurrent) setError(getErrorMessage(requestError, 'Could not load the audio announcement settings.'));
      })
      .finally(() => { if (isCurrent) setLoading(false); });
    return () => { isCurrent = false; };
  }, []);

  useEffect(() => {
    const urls = audioFiles.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [audioFiles]);

  const saveSettings = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    let uploadedCount = 0;
    try {
      if (audioFiles.length > 0) {
        await managementAPI.addCustomerAudioTracks(audioFiles, settings.is_active);
        uploadedCount = audioFiles.length;
      } else {
        await managementAPI.saveCustomerAudioAnnouncement(settings.is_active);
      }
      await loadSettings();
      setAudioFiles([]);
      setNotice('Customer audio tracks saved.');
    } catch (requestError) {
      if (uploadedCount > 0) {
        setAudioFiles((current) => current.slice(uploadedCount));
        await loadSettings().catch(() => {});
      }
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const toggleTrack = async (track) => {
    if (!track.id) return;
    setError('');
    try {
      await managementAPI.updateCustomerAudioTrack(track.id, !track.is_active);
      setSettings((current) => ({
        ...current,
        audios: current.audios.map((item) => item.id === track.id ? { ...item, is_active: !track.is_active } : item),
      }));
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not update this audio track.'));
    }
  };

  const moveTrack = async (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= settings.audios.length) return;

    const reordered = [...settings.audios];
    [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
    setSettings((current) => ({ ...current, audios: reordered }));
    setError('');

    try {
      await managementAPI.reorderCustomerAudioTracks(reordered.map((track) => track.id).filter(Boolean));
    } catch (requestError) {
      await loadSettings().catch(() => {});
      setError(getErrorMessage(requestError, 'Could not reorder the audio tracks.'));
    }
  };

  const deleteTrack = async (track) => {
    if (!window.confirm(`Delete "${track.audio_filename}"?`)) return;
    setError('');
    try {
      await managementAPI.deleteCustomerAudioTrack(track.id);
      setSettings((current) => ({ ...current, audios: current.audios.filter((item) => item.id !== track.id) }));
      setNotice('Audio track deleted.');
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not delete this audio track.'));
    }
  };

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-slate-800">Customer Site Audio</h1>
        <p className="mt-1 text-sm text-slate-500">Add multiple audio tracks. Active tracks play in order when a customer visits the storefront.</p>
      </header>

      {error && <p role="alert" className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}

      <form onSubmit={saveSettings} className="space-y-5 rounded-2xl border border-white/30 bg-white/10 p-5 shadow-sm backdrop-blur-md sm:p-6">
        <div>
          <label htmlFor="customer-audio-files" className="mb-2 block text-sm font-semibold text-slate-700">Add audio files</label>
          <label htmlFor="customer-audio-files" className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/40 bg-white/20 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-white/30">
            <UploadCloud size={17} /> Choose audio files
          </label>
          <input
            id="customer-audio-files"
            className="sr-only"
            type="file"
            multiple
            accept=".mp3,.wav,.ogg,.m4a,.aac,audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/aac"
            onChange={(event) => {
              const selectedFiles = Array.from(event.target.files || []);
              const supportedFiles = selectedFiles.filter((file) => (
                file.size <= 20 * 1024 * 1024
                && /\.(mp3|wav|ogg|m4a|aac)$/i.test(file.name)
              ));
              const rejectedCount = selectedFiles.length - supportedFiles.length;
              setAudioFiles((current) => [...current, ...supportedFiles].slice(0, 20));
              if (rejectedCount > 0) {
                setError(`${rejectedCount} audio file(s) were skipped. Use MP3, WAV, OGG, M4A or AAC and keep each file at or below 20 MB.`);
              } else {
                setError('');
              }
              setNotice('');
              event.target.value = '';
            }}
          />
          <p className="mt-2 text-xs text-slate-500">MP3, WAV, OGG, M4A, or AAC. Select multiple files; each file can be up to 20 MB.</p>
        </div>

        {audioFiles.length > 0 && (
          <div className="space-y-3 rounded-xl border border-orange-200 bg-orange-50/60 p-4">
            <h2 className="text-sm font-bold text-slate-800">Ready to upload ({audioFiles.length})</h2>
            {audioFiles.map((file, index) => (
              <div key={`${file.name}-${index}`} className="space-y-2 rounded-lg bg-white p-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="truncate text-sm font-medium text-slate-700">{file.name}</p>
                  <button type="button" onClick={() => setAudioFiles((current) => current.filter((_, itemIndex) => itemIndex !== index))} className="text-xs font-semibold text-red-600">Remove</button>
                </div>
                <audio controls preload="metadata" src={previews[index]} className="w-full" />
                        <button type="submit" disabled={loading || saving} className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60">
          <Save size={16} /> {saving ? 'Saving…' : 'Save audio settings'}
        </button>
              </div>
            ))}
          </div>
        )}

        <div className="space-y-3">
          <h2 className="text-sm font-bold text-slate-800">Audio library ({settings.audios.length})</h2>
          {loading ? <p className="text-sm text-slate-500">Loading audio tracks…</p> : settings.audios.length === 0 ? (
            <p className="rounded-xl border border-dashed p-5 text-center text-sm text-slate-500">No audio tracks uploaded yet.</p>
          ) : settings.audios.map((track, index) => (
            <article key={track.id || track.audio_url} className="space-y-3 rounded-xl border border-white/40 bg-white/50 p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-700">{index + 1}</span>
                  <p className="truncate text-sm font-semibold text-slate-800">{track.audio_filename}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  {track.id ? <>
                    <button type="button" onClick={() => moveTrack(index, -1)} disabled={index === 0} aria-label={`Move ${track.audio_filename} up`} className="rounded-lg border border-slate-200 p-1.5 text-slate-600 disabled:cursor-not-allowed disabled:opacity-30"><ArrowUp size={14} /></button>
                    <button type="button" onClick={() => moveTrack(index, 1)} disabled={index === settings.audios.length - 1} aria-label={`Move ${track.audio_filename} down`} className="rounded-lg border border-slate-200 p-1.5 text-slate-600 disabled:cursor-not-allowed disabled:opacity-30"><ArrowDown size={14} /></button>
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
                      <input type="checkbox" checked={Boolean(track.is_active)} onChange={() => toggleTrack(track)} className="sr-only peer" />
                      <span className="relative h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-orange-600 peer-focus-visible:ring-2 peer-focus-visible:ring-orange-400 after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
                      <span>Active</span>
                    </label>
                  </> : <span className="text-xs text-slate-500">Legacy track</span>}
                  {track.id && <button type="button" onClick={() => deleteTrack(track)} aria-label={`Delete ${track.audio_filename}`} className="rounded-lg border border-red-200 p-2 text-red-600"><Trash2 size={15} /></button>}
                </div>
              </div>
              <audio controls preload="metadata" src={track.audio_url} className="w-full" />
            </article>
          ))}
        </div>

        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/25 bg-white/10 p-4">
          <input type="checkbox" checked={Boolean(settings.is_active)} onChange={(event) => setSettings((current) => ({ ...current, is_active: event.target.checked }))} className="sr-only peer" />
          <span className="relative h-6 w-11 shrink-0 rounded-full bg-slate-300 transition peer-checked:bg-orange-600 peer-focus-visible:ring-2 peer-focus-visible:ring-orange-400 after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
          <span><span className="block text-sm font-semibold text-slate-800">Enable audio for customers</span><span className="mt-0.5 block text-xs text-slate-500">Only active tracks play on the customer site.</span></span>
        </label>

        <p className="text-xs leading-5 text-slate-500">Browsers may block sound that starts automatically. If that happens, playback starts after the customer interacts with the page.</p>

      </form>

      <div className="flex items-center gap-2 text-xs text-slate-500"><Volume2 size={15} />Audio-only playback; no image or blocking popup is shown to customers.</div>
    </section>
  );
};

export default CustomerAudioAnnouncementSettings;
