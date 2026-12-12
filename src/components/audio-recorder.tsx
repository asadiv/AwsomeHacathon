"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui";

type Props = {
  labels: {
    record: string;
    stop: string;
    reRecord: string;
    removeRecording: string;
    preview: string;
    duration: string;
  };
  onBlobChange: (blob: Blob | null) => void;
};

export function AudioRecorder({ labels, onBlobChange }: Props) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [url, setUrl] = useState<string | null>(null);
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<BlobPart[]>([]);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearInterval(timer.current);
      if (url) URL.revokeObjectURL(url);
      mediaRecorder.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, [url]);

  async function start() {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const recorder = new MediaRecorder(stream);
    chunks.current = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.current.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunks.current, { type: recorder.mimeType || "audio/webm" });
      const objectUrl = URL.createObjectURL(blob);
      setUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return objectUrl;
      });
      onBlobChange(blob);
      stream.getTracks().forEach((t) => t.stop());
    };
    mediaRecorder.current = recorder;
    recorder.start();
    setRecording(true);
    setSeconds(0);
    timer.current = window.setInterval(() => setSeconds((s) => s + 1), 1000);
  }

  function stop() {
    mediaRecorder.current?.stop();
    setRecording(false);
    if (timer.current) window.clearInterval(timer.current);
  }

  function clear() {
    if (url) URL.revokeObjectURL(url);
    setUrl(null);
    setSeconds(0);
    onBlobChange(null);
  }

  return (
    <div className="rounded-2xl border border-dashed border-brand-300 bg-brand-50/60 p-4">
      <div className="flex flex-wrap items-center gap-3">
        {!recording && !url && (
          <Button type="button" onClick={start}>
            <Mic className="h-4 w-4" />
            {labels.record}
          </Button>
        )}
        {recording && (
          <Button type="button" variant="danger" onClick={stop}>
            <Square className="h-4 w-4" />
            {labels.stop}
          </Button>
        )}
        {url && !recording && (
          <>
            <Button type="button" variant="secondary" onClick={() => { clear(); void start(); }}>
              <RotateCcw className="h-4 w-4" />
              {labels.reRecord}
            </Button>
            <Button type="button" variant="ghost" onClick={clear}>
              <Trash2 className="h-4 w-4" />
              {labels.removeRecording}
            </Button>
          </>
        )}
        <div className="flex items-center gap-2 text-sm text-ink-600">
          {recording && <span className="recording-dot" />}
          <span>
            {labels.duration}: {Math.floor(seconds / 60)}:
            {String(seconds % 60).padStart(2, "0")}
          </span>
        </div>
      </div>
      {url && (
        <div className="mt-3">
          <p className="mb-1 text-xs font-medium text-ink-500">{labels.preview}</p>
          <audio controls src={url} className="w-full" />
        </div>
      )}
    </div>
  );
}
