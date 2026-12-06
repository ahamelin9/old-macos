// Opening one of Finder's documents in a window of its own: one window per
// document, so opening it again brings that one back. Finder uses it, and so
// does the Wii Menu's letter button (OS/Wii), which opens About Me.
import { useCallback } from 'react';
import { useWindows } from '../../../contexts/useWindows';
import type { DocumentNode } from './finderFiles';
import TextDocument from './TextDocument';

export const useShowDocument = () => {
  const { windows, openWindow, focusWindow, restoreWindow } = useWindows();
  return useCallback((node: DocumentNode) => {
    const already = windows.find(w => !w.appId && w.title === node.name);
    if (!already) openWindow(node.name, <TextDocument body={node.body} />);
    else if (already.minimized) restoreWindow(already.id);
    else focusWindow(already.id);
  }, [windows, openWindow, focusWindow, restoreWindow]);
};
