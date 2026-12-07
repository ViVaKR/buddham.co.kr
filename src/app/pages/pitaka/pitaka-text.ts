/** 독송 화면과 편찬실이 같은 글꼴·줄바꿈을 쓰도록 모아 둔다 */
export const htmlLang = (language: string): string => (language === 'lzh' ? 'zh-Hant' : language);

export const textClass = (language: string): string => {
  if (language === 'lzh') return 'font-hanmun text-2xl leading-loose tracking-wide text-slate-800';
  if (language === 'ko') return 'font-sutra text-lg leading-loose break-keep text-slate-900';
  return 'font-sanskrit text-base leading-relaxed italic text-slate-600';
};
