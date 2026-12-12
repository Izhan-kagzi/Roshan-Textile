import React, { useRef, useState } from 'react';
import { Upload, X, Image as ImageIcon, Film, Loader2 } from 'lucide-react';
import { API_BASE, getAuthToken } from '../lib/api.js';
import { resolveMediaUrl } from '../lib/media.js';

interface MediaDropzoneProps {
  label: string;
  acceptType?: 'image' | 'video';
  multiple?: boolean;
  value?: string;
  values?: string[];
  onChange?: (url: string) => void;
  onChangeMultiple?: (urls: string[]) => void;
  helperText?: string;
}

const ACCEPTED_MIME_TYPES = {
  image: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif', 'image/avif'],
  video: ['video/mp4', 'video/webm', 'video/quicktime'],
};

const MAX_BYTES = 25 * 1024 * 1024;

export const MediaDropzone: React.FC<MediaDropzoneProps> = ({
  label,
  acceptType = 'image',
  multiple = false,
  value = '',
  values = [],
  onChange,
  onChangeMultiple,
  helperText,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const allowedTypes = ACCEPTED_MIME_TYPES[acceptType];
  const acceptAttr = allowedTypes.join(',');

  const uploadSingleFile = async (file: File): Promise<string> => {
    const fileType = file.type.toLowerCase();
    if (!allowedTypes.includes(fileType)) {
      throw new Error(
        acceptType === 'video'
          ? `Unsupported video "${file.name}". Please use MP4, WebM, or MOV.`
          : `Unsupported image "${file.name}". Please use JPG, PNG, WebP, GIF, or AVIF.`
      );
    }

    if (file.size === 0) {
      throw new Error(`"${file.name}" is empty.`);
    }

    if (file.size > MAX_BYTES) {
      throw new Error(`"${file.name}" exceeds the 25 MB limit.`);
    }

    const token = getAuthToken();
    const res = await fetch(`${API_BASE}/admin/upload`, {
      method: 'POST',
      headers: {
        'Content-Type': fileType,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: file,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.url) {
      throw new Error(data.error || `Failed to upload "${file.name}".`);
    }

    return data.url as string;
  };

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadError('');
    setIsUploading(true);

    try {
      const selected = multiple ? Array.from(fileList) : [fileList[0]];
      const uploadedUrls: string[] = [];

      for (const file of selected) {
        const url = await uploadSingleFile(file);
        uploadedUrls.push(url);
      }

      if (multiple && onChangeMultiple) {
        onChangeMultiple([...values, ...uploadedUrls]);
      } else if (!multiple && onChange && uploadedUrls[0]) {
        onChange(uploadedUrls[0]);
      }
    } catch (err: any) {
      setUploadError(err?.message || 'Upload failed. Please try again.');
    } finally {
      setIsUploading(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const openFilePicker = () => {
    if (!isUploading) {
      inputRef.current?.click();
    }
  };

  const handleRemoveMulti = (index: number) => {
    if (!onChangeMultiple) return;
    onChangeMultiple(values.filter((_, idx) => idx !== index));
  };

  const handleMakePrimary = (index: number) => {
    if (!onChangeMultiple || index === 0) return;
    const next = [...values];
    const [picked] = next.splice(index, 1);
    next.unshift(picked);
    onChangeMultiple(next);
  };

  const activeItems = multiple ? values.filter(Boolean) : value ? [value] : [];

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="block uppercase tracking-wider text-zinc-600 text-xs">
          {label}
        </label>
        {activeItems.length > 0 && (
          <button
            type="button"
            onClick={openFilePicker}
            disabled={isUploading}
            className="text-[11px] uppercase tracking-wider text-zinc-950 underline hover:text-zinc-600 disabled:opacity-50"
          >
            {multiple ? 'Add More from PC' : 'Replace from PC'}
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={acceptAttr}
        multiple={multiple}
        onChange={e => handleFiles(e.target.files)}
        className="hidden"
      />

      {/* Preview for Single File Mode */}
      {!multiple && value && (
        <div className="border border-zinc-200 bg-zinc-50 overflow-hidden">
          <div className="aspect-[16/9] bg-zinc-950 relative overflow-hidden">
            {acceptType === 'video' ? (
              <video
                src={value}
                controls
                muted
                playsInline
                className="w-full h-full object-cover"
              />
            ) : (
              <img
                src={resolveMediaUrl(value)}
                alt={label}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            )}
            <button
              type="button"
              onClick={() => onChange?.('')}
              aria-label="Remove uploaded media"
              className="absolute top-2.5 right-2.5 w-8 h-8 bg-zinc-950/85 hover:bg-zinc-950 text-white flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="px-3 py-2 flex items-center justify-between text-[11px] text-zinc-500 border-t border-zinc-200 bg-white">
            <span className="truncate">Ready · Drop a new file below to replace</span>
            <button
              type="button"
              onClick={openFilePicker}
              className="text-zinc-950 font-medium underline shrink-0 ml-3"
            >
              Choose File
            </button>
          </div>
        </div>
      )}

      {/* Preview Grid for Multiple Photos Mode */}
      {multiple && activeItems.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
          {activeItems.map((imgUrl, idx) => (
            <div
              key={`${imgUrl}-${idx}`}
              className="group relative aspect-[4/5] bg-zinc-100 border border-zinc-200 overflow-hidden"
            >
              <img
                src={resolveMediaUrl(imgUrl)}
                alt={`Product photo ${idx + 1}`}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <button
                type="button"
                onClick={() => handleRemoveMulti(idx)}
                aria-label="Remove photo"
                className="absolute top-1.5 right-1.5 w-6 h-6 bg-zinc-950/85 hover:bg-zinc-950 text-white flex items-center justify-center transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
              {idx === 0 ? (
                <span className="absolute bottom-1.5 left-1.5 bg-zinc-950 text-white text-[9px] uppercase tracking-widest px-1.5 py-0.5">
                  Primary
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => handleMakePrimary(idx)}
                  className="absolute bottom-1.5 left-1.5 bg-white/95 hover:bg-zinc-950 hover:text-white text-zinc-950 text-[9px] uppercase tracking-wider px-1.5 py-0.5 border border-zinc-300 transition-colors"
                >
                  Set Primary
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Drag & Drop + Browse from PC Area */}
      <div
        role="button"
        tabIndex={0}
        onClick={openFilePicker}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openFilePicker();
          }
        }}
        onDragEnter={handleDragOver}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`w-full border border-dashed transition-colors cursor-pointer px-4 py-6 text-center flex flex-col items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 ${
          isDragging
            ? 'border-zinc-950 bg-zinc-100'
            : 'border-zinc-300 bg-zinc-50 hover:border-zinc-950 hover:bg-zinc-100/70'
        } ${isUploading ? 'opacity-70 pointer-events-none' : ''}`}
      >
        <div className="w-10 h-10 border border-zinc-300 bg-white flex items-center justify-center text-zinc-800">
          {isUploading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : acceptType === 'video' ? (
            <Film className="w-4 h-4" />
          ) : activeItems.length > 0 ? (
            <Upload className="w-4 h-4" />
          ) : (
            <ImageIcon className="w-4 h-4" />
          )}
        </div>

        <div className="space-y-0.5">
          <p className="text-xs font-medium text-zinc-950">
            {isUploading
              ? 'Uploading to studio vault...'
              : isDragging
              ? 'Release to upload file'
              : acceptType === 'video'
              ? 'Drag & drop a video here, or browse from PC'
              : multiple
              ? 'Drag & drop photos here, or browse from PC'
              : 'Drag & drop a photo here, or browse from PC'}
          </p>
          <p className="text-[11px] text-zinc-500">
            {acceptType === 'video'
              ? 'MP4, WebM, MOV · Up to 25 MB'
              : `JPG, PNG, WebP, AVIF · Up to 25 MB${multiple ? ' · Multiple files allowed' : ''}`}
          </p>
        </div>

        <span className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-950 text-white text-[10px] uppercase tracking-[0.18em]">
          <Upload className="w-3 h-3" />
          <span>Choose from Computer</span>
        </span>
      </div>

      {helperText && !uploadError && (
        <p className="text-[11px] text-zinc-500 leading-relaxed">{helperText}</p>
      )}

      {uploadError && (
        <p role="alert" className="text-[11px] text-red-600 font-medium">
          {uploadError}
        </p>
      )}
    </div>
  );
};
