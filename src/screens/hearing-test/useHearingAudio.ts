import { useCallback, useEffect, useRef } from 'react'
import { createHearingAudio, prefetchHearingAudio, type HearingAudio } from './audio'

/**
 * The section's single AudioContext. It is created on first use, from a tap, because browsers only
 * let a page play sound after a gesture; it is closed when the section goes away. The recordings
 * start downloading as soon as the section mounts.
 */
export function useHearingAudio(volume: number): () => HearingAudio {
  const audio = useRef<HearingAudio | null>(null)
  const volumeRef = useRef(volume)

  useEffect(() => {
    volumeRef.current = volume
    audio.current?.setVolume(volume)
  }, [volume])

  useEffect(() => {
    // A failed download shows up, with a way to retry, when the sound is played.
    prefetchHearingAudio().catch(() => {})
    return () => {
      audio.current?.close()
      audio.current = null
    }
  }, [])

  return useCallback(() => (audio.current ??= createHearingAudio(volumeRef.current)), [])
}
