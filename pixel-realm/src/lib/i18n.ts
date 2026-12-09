const dict = {
  title: 'Pixel Realm', tagline: 'Draw together. Guess fast. Share your art.', name: 'Your name', create: 'Create room', join: 'Join',
  code: 'Room code (optional)', gallery: 'Gallery', save: 'Save to gallery', export: 'Export PNG', undo: 'Undo', redo: 'Redo',
  chat: 'Say something…', send: 'Send', start: 'Start game', players: 'Players', drawing: 'is drawing', yourWord: 'Your word',
  guess: 'Guess the drawing…', search: 'Search artworks', top: 'Top', newest: 'Newest', replay: 'Time-lapse', report: 'Report',
  canvasHint: 'Space/right-drag to pan · wheel to zoom · arrow keys + Enter to draw with keyboard · 1-9 colors · E erase',
};
export const useT = () => (k: keyof typeof dict) => dict[k];
