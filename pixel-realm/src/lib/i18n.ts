import { create } from 'zustand';
const dict = {
  en: { title: 'Pixel Realm', tagline: 'Draw together. Guess fast. Share your art.', name: 'Your name', create: 'Create room', join: 'Join', code: 'Room code', gallery: 'Gallery', save: 'Save to gallery', export: 'Export PNG', undo: 'Undo', redo: 'Redo', chat: 'Say something…', send: 'Send', start: 'Start game', players: 'Players', drawing: 'is drawing', yourWord: 'Your word', guess: 'Guess the drawing…', search: 'Search artworks', top: 'Top', newest: 'Newest', replay: 'Time-lapse', report: 'Report', saved: 'Saved!', signin: 'Sign in', canvasHint: 'Space/right-drag to pan · wheel to zoom · arrows + Enter to draw with keyboard' },
  ar: { title: 'عالم البكسل', tagline: 'ارسموا معاً. خمّن بسرعة. شارك فنك.', name: 'اسمك', create: 'إنشاء غرفة', join: 'انضمام', code: 'رمز الغرفة', gallery: 'المعرض', save: 'حفظ في المعرض', export: 'تصدير PNG', undo: 'تراجع', redo: 'إعادة', chat: 'اكتب شيئاً…', send: 'إرسال', start: 'ابدأ اللعبة', players: 'اللاعبون', drawing: 'يرسم الآن', yourWord: 'كلمتك', guess: 'خمّن الرسمة…', search: 'ابحث في الأعمال', top: 'الأعلى', newest: 'الأحدث', replay: 'إعادة الرسم', report: 'إبلاغ', saved: 'تم الحفظ!', signin: 'تسجيل الدخول', canvasHint: 'مسافة/سحب يمين للتحريك · العجلة للتكبير · الأسهم + Enter للرسم بلوحة المفاتيح' },
};
type Lang = 'en' | 'ar';
export const useLang = create<{ lang: Lang; set: (l: Lang) => void }>((set) => ({
  lang: 'en',
  set: (lang) => { try { localStorage.setItem('pr_lang', lang); } catch {} set({ lang }); },
}));
export const useT = () => { const lang = useLang((s) => s.lang); return (k: keyof typeof dict.en) => dict[lang][k] ?? k; };
