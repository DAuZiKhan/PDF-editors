'use client';
import * as React from 'react';
import {
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@pdforge/ui';
import type { ToolDefinition } from '@pdforge/shared/tools';

/**
 * Each tool wires its own options state via a small builder hook. The runner
 * only needs `panel` (rendered to the right of the upload zone) and
 * `getOptions` (called when the user hits Run).
 */
export interface OptionsBundle<O = unknown> {
  panel: React.ReactNode;
  getOptions: () => O;
}

export function useToolOptions(tool: ToolDefinition): OptionsBundle {
  switch (tool.slug) {
    case 'split-pdf':
      return useSplit();
    case 'remove-pages':
    case 'extract-pages':
      return usePageSpec(tool.slug === 'remove-pages' ? 'pages to remove' : 'pages to extract');
    case 'rotate-pdf':
      return useRotate();
    case 'compress-pdf':
      return useCompress();
    case 'jpg-to-pdf':
      return useJpgToPdf();
    case 'page-numbers':
      return usePageNumbers();
    case 'watermark-pdf':
      return useWatermark();
    case 'protect-pdf':
      return useProtect();
    case 'unlock-pdf':
      return useUnlock();
    case 'pdf-to-jpg':
      return usePdfToJpg();
    case 'pdf-to-pdfa':
      return usePdfA();
    case 'ocr-pdf':
      return useOcr();
    default:
      return { panel: null, getOptions: () => ({}) };
  }
}

function useSplit(): OptionsBundle {
  const [mode, setMode] = React.useState<'ranges' | 'every'>('ranges');
  const [ranges, setRanges] = React.useState('1-3,4-6');
  const [everyN, setEveryN] = React.useState(1);
  return {
    panel: (
      <div className="space-y-4">
        <div className="space-y-2">
          <Label>Split mode</Label>
          <Select value={mode} onValueChange={(v) => setMode(v as 'ranges' | 'every')}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ranges">By page ranges</SelectItem>
              <SelectItem value="every">Every N pages</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {mode === 'ranges' ? (
          <div className="space-y-2">
            <Label htmlFor="ranges">Ranges</Label>
            <Input id="ranges" value={ranges} onChange={(e) => setRanges(e.target.value)} placeholder="1-3,4-6,7" />
            <p className="text-xs text-muted-foreground">Comma-separated. Each range becomes a file.</p>
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="everyN">Every N pages</Label>
            <Input
              id="everyN"
              type="number"
              min={1}
              value={everyN}
              onChange={(e) => setEveryN(Math.max(1, parseInt(e.target.value || '1', 10)))}
            />
          </div>
        )}
      </div>
    ),
    getOptions: () => (mode === 'ranges' ? { mode, ranges } : { mode, everyN }),
  };
}

function usePageSpec(label: string): OptionsBundle {
  const [pages, setPages] = React.useState('1');
  return {
    panel: (
      <div className="space-y-2">
        <Label htmlFor="pages">{label}</Label>
        <Input id="pages" value={pages} onChange={(e) => setPages(e.target.value)} placeholder="1,3-5" />
      </div>
    ),
    getOptions: () => ({ pages }),
  };
}

function useRotate(): OptionsBundle {
  const [angle, setAngle] = React.useState<90 | 180 | 270>(90);
  const [pages, setPages] = React.useState('');
  return {
    panel: (
      <div className="space-y-4">
        <div className="space-y-2">
          <Label>Rotation</Label>
          <Select value={String(angle)} onValueChange={(v) => setAngle(parseInt(v, 10) as 90 | 180 | 270)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="90">90° clockwise</SelectItem>
              <SelectItem value="180">180°</SelectItem>
              <SelectItem value="270">270° clockwise</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="rotPages">Pages (optional)</Label>
          <Input id="rotPages" value={pages} onChange={(e) => setPages(e.target.value)} placeholder="leave blank for all" />
        </div>
      </div>
    ),
    getOptions: () => (pages ? { angle, pages } : { angle }),
  };
}

function useCompress(): OptionsBundle {
  const [preset, setPreset] = React.useState<'low' | 'recommended' | 'extreme'>('recommended');
  return {
    panel: (
      <div className="space-y-2">
        <Label>Preset</Label>
        <Select value={preset} onValueChange={(v) => setPreset(v as typeof preset)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="low">Low (best quality)</SelectItem>
            <SelectItem value="recommended">Recommended</SelectItem>
            <SelectItem value="extreme">Extreme (smallest)</SelectItem>
          </SelectContent>
        </Select>
      </div>
    ),
    getOptions: () => ({ preset }),
  };
}

function useJpgToPdf(): OptionsBundle {
  const [pageSize, setPageSize] = React.useState<'fit' | 'a4' | 'letter'>('a4');
  const [orientation, setOrientation] = React.useState<'portrait' | 'landscape'>('portrait');
  const [margin, setMargin] = React.useState(36);
  return {
    panel: (
      <div className="space-y-4">
        <div className="space-y-2">
          <Label>Page size</Label>
          <Select value={pageSize} onValueChange={(v) => setPageSize(v as typeof pageSize)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="fit">Fit to image</SelectItem>
              <SelectItem value="a4">A4</SelectItem>
              <SelectItem value="letter">US Letter</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Orientation</Label>
          <Select value={orientation} onValueChange={(v) => setOrientation(v as typeof orientation)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="portrait">Portrait</SelectItem>
              <SelectItem value="landscape">Landscape</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="margin">Margin (pt)</Label>
          <Input
            id="margin"
            type="number"
            min={0}
            max={72}
            value={margin}
            onChange={(e) => setMargin(parseInt(e.target.value || '0', 10))}
          />
        </div>
      </div>
    ),
    getOptions: () => ({ pageSize, orientation, margin }),
  };
}

function usePageNumbers(): OptionsBundle {
  const [position, setPosition] = React.useState('bottom-center');
  const [fontSize, setFontSize] = React.useState(12);
  const [startAt, setStartAt] = React.useState(1);
  const [format, setFormat] = React.useState('Page {n} / {total}');
  return {
    panel: (
      <div className="space-y-4">
        <div className="space-y-2">
          <Label>Position</Label>
          <Select value={position} onValueChange={setPosition}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'].map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="fmt">Format</Label>
          <Input id="fmt" value={format} onChange={(e) => setFormat(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="size">Font size</Label>
            <Input id="size" type="number" min={6} max={72} value={fontSize} onChange={(e) => setFontSize(parseInt(e.target.value || '12', 10))} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="start">Start at</Label>
            <Input id="start" type="number" min={1} value={startAt} onChange={(e) => setStartAt(parseInt(e.target.value || '1', 10))} />
          </div>
        </div>
      </div>
    ),
    getOptions: () => ({ position, fontSize, startAt, format }),
  };
}

function useWatermark(): OptionsBundle {
  const [text, setText] = React.useState('CONFIDENTIAL');
  const [opacity, setOpacity] = React.useState(0.3);
  const [angle, setAngle] = React.useState(-45);
  const [fontSize, setFontSize] = React.useState(72);
  return {
    panel: (
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="wmText">Text</Label>
          <Input id="wmText" value={text} onChange={(e) => setText(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="wmOpacity">Opacity</Label>
            <Input id="wmOpacity" type="number" step={0.05} min={0.05} max={1} value={opacity} onChange={(e) => setOpacity(parseFloat(e.target.value || '0.3'))} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="wmAngle">Angle</Label>
            <Input id="wmAngle" type="number" min={-90} max={90} value={angle} onChange={(e) => setAngle(parseInt(e.target.value || '-45', 10))} />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="wmSize">Font size</Label>
          <Input id="wmSize" type="number" min={8} max={200} value={fontSize} onChange={(e) => setFontSize(parseInt(e.target.value || '72', 10))} />
        </div>
      </div>
    ),
    getOptions: () => ({ text, opacity, angle, fontSize }),
  };
}

function useProtect(): OptionsBundle {
  const [userPassword, setUserPassword] = React.useState('');
  const [ownerPassword, setOwnerPassword] = React.useState('');
  return {
    panel: (
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="userPwd">Password</Label>
          <Input id="userPwd" type="password" value={userPassword} onChange={(e) => setUserPassword(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ownerPwd">Owner password (optional)</Label>
          <Input id="ownerPwd" type="password" value={ownerPassword} onChange={(e) => setOwnerPassword(e.target.value)} />
          <p className="text-xs text-muted-foreground">Defaults to user password if blank.</p>
        </div>
      </div>
    ),
    getOptions: () => (ownerPassword ? { userPassword, ownerPassword } : { userPassword }),
  };
}

function useUnlock(): OptionsBundle {
  const [password, setPassword] = React.useState('');
  return {
    panel: (
      <div className="space-y-2">
        <Label htmlFor="ulPwd">Password</Label>
        <Input id="ulPwd" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
    ),
    getOptions: () => ({ password }),
  };
}

function usePdfToJpg(): OptionsBundle {
  const [dpi, setDpi] = React.useState(150);
  return {
    panel: (
      <div className="space-y-2">
        <Label htmlFor="dpi">Render DPI</Label>
        <Input id="dpi" type="number" min={72} max={300} value={dpi} onChange={(e) => setDpi(parseInt(e.target.value || '150', 10))} />
      </div>
    ),
    getOptions: () => ({ dpi }),
  };
}

function usePdfA(): OptionsBundle {
  const [profile, setProfile] = React.useState<'1b' | '2b' | '3b'>('2b');
  return {
    panel: (
      <div className="space-y-2">
        <Label>Profile</Label>
        <Select value={profile} onValueChange={(v) => setProfile(v as typeof profile)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1b">PDF/A-1b</SelectItem>
            <SelectItem value="2b">PDF/A-2b (recommended)</SelectItem>
            <SelectItem value="3b">PDF/A-3b</SelectItem>
          </SelectContent>
        </Select>
      </div>
    ),
    getOptions: () => ({ profile }),
  };
}

function useOcr(): OptionsBundle {
  const [language, setLanguage] = React.useState('eng');
  return {
    panel: (
      <div className="space-y-2">
        <Label>Language</Label>
        <Select value={language} onValueChange={setLanguage}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="eng">English</SelectItem>
            <SelectItem value="spa">Spanish</SelectItem>
            <SelectItem value="fra">French</SelectItem>
            <SelectItem value="deu">German</SelectItem>
            <SelectItem value="por">Portuguese</SelectItem>
            <SelectItem value="eng+spa">English + Spanish</SelectItem>
          </SelectContent>
        </Select>
      </div>
    ),
    getOptions: () => ({ language }),
  };
}
