// 認字還不多的孩子，按一下就聽得到題目。用瀏覽器內建的語音，不連外部服務。
export function spokenText(...parts) {
  return parts.map((part) => String(part ?? '').trim()).filter(Boolean)
    .map((part) => /[。！？]$/.test(part) ? part : part + '。').join('')
    .replace(/\b([a-h])([1-8])\b/g, (_, file, rank) => `${file.toUpperCase()} ${rank}`);
}

const chinese = (voice) => /^(zh|cmn)/i.test(voice.lang);

export function bindReadAloud(button, words, speech = globalThis.speechSynthesis) {
  if (!speech) return () => {};
  const stop = () => {
    speech.cancel();
    button.removeAttribute('data-reading');
  };
  // 裝置有語音清單卻沒有中文時，唸出來會是怪腔，按鈕就不出現。
  const offer = () => {
    const voices = speech.getVoices();
    button.hidden = voices.length > 0 && !voices.some(chinese);
  };
  offer();
  speech.addEventListener?.('voiceschanged', offer);
  button.addEventListener('click', () => {
    const reading = button.hasAttribute('data-reading');
    stop();
    if (reading) return;
    const line = new globalThis.SpeechSynthesisUtterance(words());
    line.lang = 'zh-TW';
    line.rate = .9;
    line.onend = line.onerror = () => button.removeAttribute('data-reading');
    button.setAttribute('data-reading', '');
    speech.speak(line);
  });
  globalThis.addEventListener?.('pagehide', stop);
  return stop;
}
