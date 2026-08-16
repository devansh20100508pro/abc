import React from 'react';
import {
  Crop,
  Eraser,
  Hand,
  ImagePlus,
  Paintbrush2,
  Square,
  Type,
  Wand2,
  Circle,
  Minus,
  Move,
  Sparkles,
  Triangle,
  Star,
  Diamond,
} from 'lucide-react';
import type { ToolName } from '../../types/editor';

type LeftToolbarProps = {
  onTool: (tool: ToolName) => void;
  currentTool: ToolName;
};

const toolList: { id: ToolName; label: string; icon: React.ReactNode }[] = [
  { id: 'select', label: 'Select', icon: <Hand size={18} /> },
  { id: 'crop', label: 'Crop', icon: <Crop size={18} /> },
  { id: 'resize', label: 'Resize', icon: <ImagePlus size={18} /> },
  { id: 'rotate', label: 'Rotate', icon: <Move size={18} /> },
  { id: 'brush', label: 'Brush', icon: <Paintbrush2 size={18} /> },
  { id: 'eraser', label: 'Eraser', icon: <Eraser size={18} /> },
  { id: 'text', label: 'Text', icon: <Type size={18} /> },
  { id: 'rect', label: 'Rectangle', icon: <Square size={18} /> },
  { id: 'ellipse', label: 'Ellipse', icon: <Circle size={18} /> },
  { id: 'triangle', label: 'Triangle', icon: <Triangle size={18} /> },
  { id: 'diamond', label: 'Diamond', icon: <Diamond size={18} /> },
  { id: 'star', label: 'Star', icon: <Star size={18} /> },
  { id: 'line', label: 'Line', icon: <Minus size={18} /> },
  { id: 'arrow', label: 'Arrow', icon: <Sparkles size={18} /> },
  { id: 'blur', label: 'Blur', icon: <Wand2 size={18} /> },
  { id: 'pixelate', label: 'Pixelate', icon: <Sparkles size={18} /> },
  { id: 'colorpicker', label: 'Color Picker', icon: <Paintbrush2 size={18} /> },
];

export default function LeftToolbar({ onTool, currentTool }: LeftToolbarProps) {
  return (
    <aside className="tools-panel glass-panel" aria-label="Editor tools">
      {toolList.map((tool) => (
        <button
          key={tool.id}
          className={`tool-button ${currentTool === tool.id ? 'active' : ''}`}
          title={tool.label}
          aria-label={tool.label}
          onClick={() => onTool(tool.id)}
        >
          {tool.icon}
        </button>
      ))}
    </aside>
  );
}
