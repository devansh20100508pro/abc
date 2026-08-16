import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import type { Adjustments, EditorLayer, FilterName, ToolName } from '../../types/editor';
import { buildFilterString } from '../../utils/imageProcessing';

type CanvasEditorProps = {
  imageSrc: string | null;
  originalImageSrc: string | null;
  layers: EditorLayer[];
  setLayers: React.Dispatch<React.SetStateAction<EditorLayer[]>>;
  activeTool: ToolName;
  selectedLayerId: string | null;
  setSelectedLayerId: (id: string | null) => void;
  zoom: number;
  setZoom: React.Dispatch<React.SetStateAction<number>>;
  adjustments: Adjustments;
  filter: FilterName;
  rotation: number;
  flipX: boolean;
  flipY: boolean;
  compareMode: boolean;
  comparePosition: number;
  pan: { x: number; y: number };
  setPan: (value: { x: number; y: number }) => void;
  onUploadImage: () => void;
  onDemoImage: () => void;
  onAddTextLayer: (x: number, y: number) => void;
  onAddShapeLayer: (shape: 'rect' | 'ellipse' | 'triangle' | 'diamond' | 'star' | 'line' | 'arrow' | 'circle', start: { x: number; y: number }, end: { x: number; y: number }) => void;
  pickedColor: string;
};

export default function CanvasEditor({
  imageSrc,
  originalImageSrc,
  layers,
  setLayers,
  activeTool,
  selectedLayerId,
  setSelectedLayerId,
  zoom,
  setZoom,
  adjustments,
  filter,
  rotation,
  flipX,
  flipY,
  compareMode,
  comparePosition,
  pan,
  setPan,
  onUploadImage,
  onDemoImage,
  onAddTextLayer,
  onAddShapeLayer,
  pickedColor,
}: CanvasEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef<{
    active: boolean;
    start: { x: number; y: number } | null;
    last: { x: number; y: number } | null;
    shape: 'rect' | 'ellipse' | 'triangle' | 'diamond' | 'star' | 'line' | 'arrow' | 'circle' | null;
    mode: 'move' | 'create' | 'draw' | null;
  }>({
    active: false,
    start: null,
    last: null,
    shape: null,
    mode: null,
  });
  const [isDraggingViewport, setIsDraggingViewport] = useState(false);
  const [dragOrigin, setDragOrigin] = useState({ x: 0, y: 0 });
  const activeLayerIdRef = useRef<string | null>(null);

  useEffect(() => {
    drawCanvas();
  }, [imageSrc, layers, adjustments, filter, rotation, flipX, flipY, zoom, pan, compareMode, comparePosition, originalImageSrc]);

  const fitImageToCanvas = useMemo(() => {
    return (imgWidth: number, imgHeight: number, canvasWidth: number, canvasHeight: number, currentZoom: number) => {
      const scale = Math.min(canvasWidth / imgWidth, canvasHeight / imgHeight) * currentZoom;
      return { width: imgWidth * scale, height: imgHeight * scale };
    };
  }, []);

  function drawCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#0b1020';
    ctx.fillRect(0, 0, width, height);

    for (let y = 0; y < height; y += 20) {
      for (let x = 0; x < width; x += 20) {
        ctx.fillStyle = ((x / 20 + y / 20) % 2 === 0) ? '#111827' : '#0b1220';
        ctx.fillRect(x, y, 20, 20);
      }
    }

    if (!imageSrc) return;

    const img = new Image();
    img.onload = () => {
      const target = fitImageToCanvas(img.width, img.height, width, height, zoom);
      const x = width / 2 - target.width / 2 + pan.x;
      const y = height / 2 - target.height / 2 + pan.y;

      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
      ctx.translate(-width / 2, -height / 2);
      ctx.filter = buildFilterString(adjustments, filter);
      ctx.drawImage(img, x, y, target.width, target.height);
      ctx.restore();

      if (compareMode && originalImageSrc) {
        const reference = new Image();
        reference.onload = () => {
          const originalTarget = fitImageToCanvas(reference.width, reference.height, width, height, zoom);
          const originalX = width / 2 - originalTarget.width / 2 + pan.x;
          const originalY = height / 2 - originalTarget.height / 2 + pan.y;
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, width * (comparePosition / 100), height);
          ctx.clip();
          ctx.filter = 'none';
          ctx.drawImage(reference, originalX, originalY, originalTarget.width, originalTarget.height);
          ctx.restore();
        };
        reference.src = originalImageSrc;
      }

      layers.forEach((layer) => {
        if (!layer.visible) return;
        ctx.save();
        ctx.globalAlpha = layer.opacity;

        if (layer.type === 'text') {
          ctx.fillStyle = layer.color;
          ctx.font = `${layer.italic ? 'italic' : 'normal'} ${layer.fontWeight} ${layer.fontSize}px ${layer.fontFamily}`;
          ctx.textAlign = layer.align;
          ctx.fillText(layer.text, x + layer.x, y + layer.y);
        }

        if (layer.type === 'shape') {
          ctx.strokeStyle = layer.stroke;
          ctx.fillStyle = layer.fill;
          ctx.lineWidth = layer.strokeWidth;

          if (layer.shape === 'rect') {
            ctx.fillRect(x + layer.x, y + layer.y, layer.width, layer.height);
            ctx.strokeRect(x + layer.x, y + layer.y, layer.width, layer.height);
          }

          if (layer.shape === 'ellipse' || layer.shape === 'circle') {
            ctx.beginPath();
            ctx.ellipse(x + layer.x + layer.width / 2, y + layer.y + layer.height / 2, Math.abs(layer.width / 2), Math.abs(layer.height / 2), 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }

          if (layer.shape === 'triangle') {
            ctx.beginPath();
            ctx.moveTo(x + layer.x + layer.width / 2, y + layer.y);
            ctx.lineTo(x + layer.x + layer.width, y + layer.y + layer.height);
            ctx.lineTo(x + layer.x, y + layer.y + layer.height);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }

          if (layer.shape === 'diamond') {
            ctx.beginPath();
            ctx.moveTo(x + layer.x + layer.width / 2, y + layer.y);
            ctx.lineTo(x + layer.x + layer.width, y + layer.y + layer.height / 2);
            ctx.lineTo(x + layer.x + layer.width / 2, y + layer.y + layer.height);
            ctx.lineTo(x + layer.x, y + layer.y + layer.height / 2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }

          if (layer.shape === 'star') {
            const cx = x + layer.x + layer.width / 2;
            const cy = y + layer.y + layer.height / 2;
            const outer = Math.min(layer.width, layer.height) / 2;
            const inner = outer * 0.5;
            ctx.beginPath();
            for (let i = 0; i < 10; i += 1) {
              const angle = (Math.PI / 5) * i - Math.PI / 2;
              const radius = i % 2 === 0 ? outer : inner;
              const px = cx + Math.cos(angle) * radius;
              const py = cy + Math.sin(angle) * radius;
              if (i === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }

          if (layer.shape === 'line') {
            ctx.beginPath();
            ctx.moveTo(x + layer.x, y + layer.y);
            ctx.lineTo(x + layer.x + layer.width, y + layer.y + layer.height);
            ctx.stroke();
          }
          if (layer.shape === 'arrow') {
            ctx.beginPath();
            ctx.moveTo(x + layer.x, y + layer.y);
            ctx.lineTo(x + layer.x + layer.width, y + layer.y + layer.height);
            ctx.stroke();
            const angle = Math.atan2(layer.height, layer.width);
            const arrowLength = 16;
            ctx.beginPath();
            ctx.moveTo(x + layer.x + layer.width, y + layer.y + layer.height);
            ctx.lineTo(x + layer.x + layer.width - Math.cos(angle - Math.PI / 6) * arrowLength, y + layer.y + layer.height - Math.sin(angle - Math.PI / 6) * arrowLength);
            ctx.lineTo(x + layer.x + layer.width - Math.cos(angle + Math.PI / 6) * arrowLength, y + layer.y + layer.height - Math.sin(angle + Math.PI / 6) * arrowLength);
            ctx.closePath();
            ctx.fill();
          }
        }

        if (layer.type === 'drawing' && layer.points.length > 1) {
          ctx.beginPath();
          ctx.moveTo(x + layer.points[0].x, y + layer.points[0].y);
          for (let i = 1; i < layer.points.length; i += 1) {
            ctx.lineTo(x + layer.points[i].x, y + layer.points[i].y);
          }
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.strokeStyle = layer.erase ? 'rgba(0,0,0,1)' : layer.color;
          ctx.lineWidth = layer.size;
          ctx.stroke();
        }

        ctx.restore();
      });
    };

    img.src = imageSrc;
  }

  function getPointerPosition(event: React.PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * event.currentTarget.width,
      y: (event.clientY - rect.top) / rect.height * event.currentTarget.height,
    };
  }

  function pointWithinLayer(point: { x: number; y: number }, layer: EditorLayer) {
    if (layer.type === 'text') {
      const width = Math.max(20, (layer.text.length * layer.fontSize * 0.58));
      return point.x >= layer.x && point.x <= layer.x + width && point.y >= layer.y - layer.fontSize && point.y <= layer.y + layer.fontSize;
    }

    if (layer.type === 'shape') {
      return point.x >= layer.x && point.x <= layer.x + layer.width && point.y >= layer.y && point.y <= layer.y + layer.height;
    }

    return false;
  }

  function handlePointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
    const point = getPointerPosition(event);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Synthetic pointer events can arrive without an active pointer capture target.
    }

    if (activeTool === 'select') {
      const hitLayer = [...layers].reverse().find((layer) => pointWithinLayer(point, layer));
      if (hitLayer) {
        setSelectedLayerId(hitLayer.id);
        if (hitLayer.type !== 'drawing') {
          setIsDraggingViewport(false);
          activeLayerIdRef.current = hitLayer.id;
          drawingRef.current = {
            active: true,
            start: point,
            last: point,
            shape: hitLayer.type === 'shape' ? hitLayer.shape : null,
            mode: 'move',
          };
        }
        return;
      }
      setIsDraggingViewport(true);
      setDragOrigin({ x: event.clientX - pan.x, y: event.clientY - pan.y });
      return;
    }

    if (activeTool === 'text') {
      onAddTextLayer(point.x, point.y);
      return;
    }

    if (activeTool === 'colorpicker') {
      const colorInput = document.getElementById('global-color-picker') as HTMLInputElement | null;
      if (colorInput) {
        colorInput.focus();
        colorInput.click();
      }
      return;
    }

    if (activeTool === 'brush' || activeTool === 'eraser') {
      const id = `drawing-${Date.now()}-${Math.random().toString(16).slice(2)}`;
      const layer: EditorLayer = {
        id,
        name: activeTool === 'eraser' ? 'Eraser' : 'Brush',
        type: 'drawing',
        visible: true,
        opacity: 1,
        color: '#f8fafc',
        size: activeTool === 'eraser' ? 18 : 10,
        erase: activeTool === 'eraser',
        points: [point],
      };
      activeLayerIdRef.current = id;
      setSelectedLayerId(id);
      setLayers((prev) => [...prev, layer]);
      drawingRef.current = { active: true, start: point, last: point, shape: null, mode: 'draw' };
      return;
    }

    const shapeTool = activeTool === 'ellipse' ? 'ellipse' : activeTool;

    if (
      shapeTool === 'rect' ||
      shapeTool === 'ellipse' ||
      shapeTool === 'triangle' ||
      shapeTool === 'diamond' ||
      shapeTool === 'star' ||
      shapeTool === 'line' ||
      shapeTool === 'arrow'
    ) {
      const shape = shapeTool === 'rect' ? 'rect' : shapeTool === 'ellipse' ? 'ellipse' : shapeTool === 'triangle' ? 'triangle' : shapeTool === 'diamond' ? 'diamond' : shapeTool === 'star' ? 'star' : shapeTool === 'line' ? 'line' : 'arrow';
      const id = `shape-${Date.now()}-${Math.random().toString(16).slice(2)}`;
      const draft: EditorLayer = {
        id,
        name: `${shape[0].toUpperCase()}${shape.slice(1)} shape`,
        type: 'shape',
        visible: true,
        opacity: 1,
        shape,
        x: point.x,
        y: point.y,
        width: 0,
        height: 0,
        fill: pickedColor + '33',
        stroke: pickedColor,
        strokeWidth: 3,
      };
      activeLayerIdRef.current = id;
      setSelectedLayerId(id);
      setLayers((prev) => [...prev, draft]);
      drawingRef.current = { active: true, start: point, last: point, shape, mode: 'create' };
    }
  }

  function handlePointerMove(event: React.PointerEvent<HTMLCanvasElement>) {
    const point = getPointerPosition(event);

    if (isDraggingViewport) {
      setPan({ x: event.clientX - dragOrigin.x, y: event.clientY - dragOrigin.y });
      return;
    }

    if (!drawingRef.current.active) return;

    const current = drawingRef.current;
    const activeLayerId = activeLayerIdRef.current;

    if (activeLayerId) {
      const item = layers.find((layer) => layer.id === activeLayerId);
      if (!item) return;

      if (current.mode === 'move' && item.type === 'shape' && current.start) {
        const dx = point.x - current.start.x;
        const dy = point.y - current.start.y;
        setLayers((prev) => prev.map((layer) => {
          if (layer.id !== activeLayerId || layer.type !== 'shape') return layer;
          return {
            ...layer,
            x: layer.x + dx,
            y: layer.y + dy,
            width: Math.max(10, layer.width),
            height: Math.max(10, layer.height),
          };
        }));
        drawingRef.current.start = point;
        drawingRef.current.last = point;
        return;
      }

      if (current.mode === 'move' && item.type === 'text' && current.start) {
        const dx = point.x - current.start.x;
        const dy = point.y - current.start.y;
        setLayers((prev) => prev.map((layer) => {
          if (layer.id !== activeLayerId || layer.type !== 'text') return layer;
          return { ...layer, x: layer.x + dx, y: layer.y + dy };
        }));
        drawingRef.current.start = point;
        drawingRef.current.last = point;
        return;
      }
    }

    if (current.mode === 'create' && current.shape && current.start && activeLayerId) {
      setLayers((prev) => prev.map((item) => {
        if (item.id !== activeLayerId || item.type !== 'shape') return item;
        return {
          ...item,
          x: Math.min(current.start!.x, point.x),
          y: Math.min(current.start!.y, point.y),
          width: Math.abs(point.x - current.start!.x),
          height: Math.abs(point.y - current.start!.y),
        };
      }));
      drawingRef.current.last = point;
      return;
    }

    if (current.mode === 'draw' && current.last && activeLayerId) {
      setLayers((prev) => prev.map((item) => {
        if (item.id !== activeLayerId || item.type !== 'drawing') return item;
        return { ...item, points: [...item.points, point] };
      }));
    }
    drawingRef.current.last = point;
  }

  function handlePointerUp() {
    if (isDraggingViewport) setIsDraggingViewport(false);
    activeLayerIdRef.current = null;
    drawingRef.current = { active: false, start: null, last: null, shape: null, mode: null };
  }

  function resetViewport() {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }

  return (
    <section className="canvas-panel glass-panel">
      <div className="canvas-shell">
        <div className="canvas-hud">
          <span className="canvas-chip">Zoom {Math.round(zoom * 100)}%</span>
          <span className="canvas-chip">{imageSrc ? 'Image ready' : 'No image'}</span>
          <button className="tool-icon-btn" onClick={resetViewport} aria-label="Reset viewport">Reset</button>
        </div>

        <canvas
          ref={canvasRef}
          width={1200}
          height={780}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          onWheel={(event) => {
            event.preventDefault();
            const delta = event.deltaY < 0 ? 0.1 : -0.1;
            setZoom((prev) => Math.min(2.5, Math.max(0.5, Number((prev + delta).toFixed(2)))));
          }}
          style={{ cursor: activeTool === 'select' ? 'grab' : 'crosshair' }}
        />

        {!imageSrc && (
          <div className="empty-state">
            <div className="empty-state-card">
              <h1 className="empty-state-title">Create. Edit. Transform.</h1>
              <p className="empty-state-subtitle">Powerful image editing with intelligent AI tools.</p>
              <div className="empty-state-actions">
                <button className="small-action primary" onClick={onUploadImage}>
                  <ImagePlus size={16} style={{ display: 'inline', marginRight: 6 }} />
                  Upload Image
                </button>
                <button className="small-action" onClick={onDemoImage}>
                  Try Demo Image
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
