'use client';
import type { ToolDefinition } from '@pdforge/shared/tools';
import { ToolRunner } from './tool-runner';
import { useToolOptions } from './tool-options';

export function ToolPageClient({ tool, maxBytes }: { tool: ToolDefinition; maxBytes: number }) {
  const { panel, getOptions } = useToolOptions(tool);
  return <ToolRunner tool={tool} optionsPanel={panel} getOptions={getOptions} maxBytes={maxBytes} />;
}
