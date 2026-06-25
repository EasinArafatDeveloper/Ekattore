'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ZoomIn, ZoomOut, Save, Image as ImageIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface CoverCropModalProps {
  isOpen: boolean;
  onClose: () => void;
  file: File | null;
  onCropComplete: (croppedFile: File) => void;
}

export function CoverCropModal({ isOpen, onClose, file, onCropComplete }: CoverCropModalProps) {
  const tCommon = useTranslations('common');
  const tProfile = useTranslations('profile');
  
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const lastOffset = useRef({ x: 0, y: 0 });

  const canvasRef = useCallback((node: HTMLCanvasElement | null) => {
    if (node) {
      setCanvas(node);
    }
  }, []);

  // Load image from selected file using Object URL
  useEffect(() => {
    if (!file || !isOpen) {
      setImage(null);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setImage(img);
      // Reset scale and offset
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      lastOffset.current = { x: 0, y: 0 };
    };
    img.onerror = (err) => {
      console.error("Failed to load cover image inside crop modal:", err);
    };
    img.src = objectUrl;

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [file, isOpen]);

  // Redraw canvas on state changes
  useEffect(() => {
    if (!canvas || !image) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Crop box parameters
    const cropWidth = 350;
    const cropHeight = 133;
    const cropY = (height - cropHeight) / 2; // (180 - 133) / 2 = 23.5px (Y=24)

    // Calculate aspect ratio fit (cover style) using natural dimensions
    const imgWidth = image.naturalWidth || image.width || cropWidth;
    const imgHeight = image.naturalHeight || image.height || cropHeight;
    const imgRatio = imgWidth / imgHeight;
    const cropRatio = cropWidth / cropHeight;

    let drawWidth = cropWidth;
    let drawHeight = cropHeight;

    if (imgRatio > cropRatio) {
      // Image is wider than crop area - fit height and scale width
      drawHeight = cropHeight;
      drawWidth = cropHeight * imgRatio;
    } else {
      // Image is taller than crop area - fit width and scale height
      drawWidth = cropWidth;
      drawHeight = cropWidth / imgRatio;
    }

    // Apply zoom
    drawWidth *= zoom;
    drawHeight *= zoom;

    // Draw centering relative to the canvas/crop area
    const x = (width - drawWidth) / 2 + offset.x;
    const y = (height - drawHeight) / 2 + offset.y;

    ctx.save();
    ctx.drawImage(image, x, y, drawWidth, drawHeight);
    ctx.restore();

    // Draw cropping mask (semi-transparent overlay with a rectangular hole)
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.beginPath();
    ctx.rect(0, 0, width, height); // Outer bounding box
    ctx.rect(0, cropY, cropWidth, cropHeight); // Inner crop window
    ctx.fill('evenodd');

    // Crop box outline
    ctx.strokeStyle = '#006A4E'; // Bangladesh Green accent
    ctx.lineWidth = 2.5;
    ctx.strokeRect(0, cropY, cropWidth, cropHeight);
    ctx.restore();
  }, [canvas, image, zoom, offset]);

  // Event handlers for dragging/panning
  const handleStart = (clientX: number, clientY: number) => {
    if (!image) return;
    setIsDragging(true);
    dragStart.current = { x: clientX, y: clientY };
    lastOffset.current = { ...offset };
  };

  const handleMove = (clientX: number, clientY: number) => {
    if (!isDragging || !image) return;
    const dx = clientX - dragStart.current.x;
    const dy = clientY - dragStart.current.y;
    setOffset({
      x: lastOffset.current.x + dx,
      y: lastOffset.current.y + dy,
    });
  };

  const handleEnd = () => {
    setIsDragging(false);
  };

  // Generate cropped rectangular cover photo file (2000px x 760px for high definition)
  const handleSave = () => {
    if (!canvas || !image) return;

    const outputCanvas = document.createElement('canvas');
    outputCanvas.width = 2000;
    outputCanvas.height = 760;
    const outCtx = outputCanvas.getContext('2d');
    if (!outCtx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Crop box parameters on our 350x180 canvas
    const cropWidth = 350;
    const cropHeight = 133;
    const cropLeft = 0;
    const cropTop = (height - cropHeight) / 2; // (180 - 133) / 2 = 23.5px

    // Calculate original image dimensions and current drawing scale/positions
    const imgWidth = image.naturalWidth || image.width || cropWidth;
    const imgHeight = image.naturalHeight || image.height || cropHeight;
    const imgRatio = imgWidth / imgHeight;
    const cropRatio = cropWidth / cropHeight;

    let drawWidth = cropWidth;
    let drawHeight = cropHeight;

    if (imgRatio > cropRatio) {
      // Image is wider than crop area - fit height and scale width
      drawHeight = cropHeight;
      drawWidth = cropHeight * imgRatio;
    } else {
      // Image is taller than crop area - fit width and scale height
      drawWidth = cropWidth;
      drawHeight = cropWidth / imgRatio;
    }

    // Apply zoom
    drawWidth *= zoom;
    drawHeight *= zoom;

    // Centering relative to the canvas/crop area
    const x = (width - drawWidth) / 2 + offset.x;
    const y = (height - drawHeight) / 2 + offset.y;

    // Scale factor: canvas draw width per original image pixel
    const scale = drawWidth / imgWidth;

    // Map canvas crop bounds back to original image space
    const sourceX = (cropLeft - x) / scale;
    const sourceY = (cropTop - y) / scale;
    const sourceWidth = cropWidth / scale;
    const sourceHeight = cropHeight / scale;

    outCtx.drawImage(
      image,
      sourceX,
      sourceY,
      sourceWidth,
      sourceHeight,
      0,
      0,
      2000,
      760
    );

    outputCanvas.toBlob((blob) => {
      if (blob) {
        const croppedFile = new File([blob], file?.name || 'cover.png', {
          type: 'image/png',
          lastModified: Date.now(),
        });
        onCropComplete(croppedFile);
        onClose();
      }
    }, 'image/png');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />

          {/* Modal content */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="w-full max-w-md bg-white dark:bg-surface-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 shadow-2xl relative z-10 p-5 flex flex-col items-center gap-4"
          >
            {/* Header */}
            <div className="flex justify-between items-center w-full border-b border-slate-100 dark:border-white/5 pb-2.5">
              <div className="flex items-center gap-2 text-bd-green-500">
                <ImageIcon size={16} />
                <h3 className="font-bold text-slate-800 dark:text-white text-sm font-bangla">
                  {tProfile('cropCoverTitle')}
                </h3>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-full text-slate-400 dark:text-white/50 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-800 dark:hover:text-white transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Canvas Crop Area (aspect ratio 350x180, crop zone is 350x133) */}
            <div className="relative w-[350px] h-[180px] rounded-xl overflow-hidden bg-slate-900 border border-slate-200 dark:border-white/10 cursor-move">
              <canvas
                ref={canvasRef}
                width={350}
                height={180}
                onMouseDown={(e) => handleStart(e.clientX, e.clientY)}
                onMouseMove={(e) => handleMove(e.clientX, e.clientY)}
                onMouseUp={handleEnd}
                onMouseLeave={handleEnd}
                onTouchStart={(e) => {
                  if (e.touches[0]) handleStart(e.touches[0].clientX, e.touches[0].clientY);
                }}
                onTouchMove={(e) => {
                  if (e.touches[0]) handleMove(e.touches[0].clientX, e.touches[0].clientY);
                }}
                onTouchEnd={handleEnd}
                className="block select-none"
              />
            </div>

            {/* Controls */}
            <div className="flex items-center gap-3 w-full px-2 text-slate-500 dark:text-white/40">
              <ZoomOut size={16} />
              <input
                type="range"
                min="1.0"
                max="3.0"
                step="0.01"
                value={zoom}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                className="flex-1 accent-bd-green-500 h-1 bg-slate-200 dark:bg-surface-700 rounded-lg appearance-none cursor-pointer"
              />
              <ZoomIn size={16} />
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-2 w-full mt-2 pt-3 border-t border-slate-100 dark:border-white/5 text-xs">
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-white/10 text-slate-600 dark:text-white/70 hover:bg-slate-50 dark:hover:bg-white/5"
              >
                {tCommon('cancel')}
              </button>
              <button
                onClick={handleSave}
                className="px-4 py-2 rounded-lg bg-bd-green-500 hover:bg-bd-green-600 text-white font-semibold flex items-center gap-1.5 shadow-md shadow-bd-green-500/20"
              >
                <Save size={13} />
                <span>{tProfile('save')}</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
