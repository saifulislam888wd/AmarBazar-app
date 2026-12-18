'use client';

import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { customerAudioAnnouncementAPI } from '../../../services/apiService';

const VISIT_STORAGE_KEY = 'amarbazar-customer-audio-announcement';

const CustomerAudioAnnouncement = () => {
  const { user, isAuthInitialized } = useAuth();
  const audioRef = useRef(null);
  const [announcement, setAnnouncement] = useState(null);

  useEffect(() => {
    if (!isAuthInitialized || (user && user.role !== 'customer')) return undefined;

    let isCurrent = true;
    customerAudioAnnouncementAPI.getActive()
      .then(({ data }) => {
        if (isCurrent) setAnnouncement(Array.isArray(data.data) ? data.data : (data.data ? [data.data] : []));
      })
      .catch((requestError) => {
        console.error('Customer audio announcement could not be loaded:', requestError);
      });

    return () => {
      isCurrent = false;
    };
  }, [isAuthInitialized, user]);

  useEffect(() => {
    const tracks = Array.isArray(announcement) ? announcement.filter((track) => track?.audio_url) : [];
    if (!tracks.length) return undefined;

    try {
      if (window.sessionStorage.getItem(VISIT_STORAGE_KEY) === 'played') return undefined;
    } catch (storageError) {
      console.error('Customer audio announcement visit state could not be read:', storageError);
    }

    let currentTrackIndex = 0;
    const audio = new Audio(tracks[currentTrackIndex].audio_url);
    audio.preload = 'auto';
    audio.autoplay = true;
    audioRef.current = audio;
    let isCurrent = true;
    let isPlaybackPending = false;

    const playNextTrack = () => {
      if (!isCurrent || currentTrackIndex >= tracks.length - 1) return;
      currentTrackIndex += 1;
      audio.src = tracks[currentTrackIndex].audio_url;
      audio.play().catch((playbackError) => {
        if (isCurrent && playbackError.name !== 'NotAllowedError' && playbackError.name !== 'AbortError') {
          console.error('Customer audio track could not be played:', playbackError);
        }
      });
    };
    audio.addEventListener('ended', playNextTrack);

    const removeGestureListeners = () => {
      document.removeEventListener('pointerdown', attemptPlayback);
      document.removeEventListener('keydown', attemptPlayback);
    };

    const attemptPlayback = () => {
      if (!isCurrent || isPlaybackPending) return;
      isPlaybackPending = true;

      audio.play()
        .then(() => {
          isPlaybackPending = false;
          if (!isCurrent) return;
          removeGestureListeners();
          try {
            window.sessionStorage.setItem(VISIT_STORAGE_KEY, 'played');
          } catch (storageError) {
            console.error('Customer audio announcement playback state could not be saved:', storageError);
          }
        })
        .catch((playbackError) => {
          isPlaybackPending = false;
          if (!isCurrent) return;
          if (playbackError.name !== 'NotAllowedError' && playbackError.name !== 'AbortError') {
            console.error('Customer audio announcement could not be played automatically:', playbackError);
          }
        });
    };

    document.addEventListener('pointerdown', attemptPlayback);
    document.addEventListener('keydown', attemptPlayback);
    attemptPlayback();

    return () => {
      isCurrent = false;
      removeGestureListeners();
      audio.removeEventListener('ended', playNextTrack);
      audio.pause();
      audioRef.current = null;
    };
  }, [announcement]);

  return null;
};

export default CustomerAudioAnnouncement;
