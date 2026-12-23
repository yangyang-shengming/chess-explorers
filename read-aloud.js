// 認字還不多的孩子，按一下就聽得到題目。用瀏覽器內建的語音，不連外部服務。
export function spokenText(...parts) {
  return parts.map((part) => String(part ?? '').trim()).filter(Boolean)
    .map((part) => /[。！？…]$/.test(part) ? part : part + '。').join('')
    .replace(/\b([a-h])([1-8])\b/g, (_, file, rank) => `${file.toUpperCase()} ${rank}`);
}

let active;
globalThis.addEventListener?.('pagehide', () => active?.());
const chinese = (voice) => /^(zh|cmn)/i.test(voice.lang);

// change(true) 在開始唸時呼叫，change(false) 在唸完或停下時呼叫，讓頁面先把音樂停住。
export function bindReadAloud(button, words, speech = globalThis.speechSynthesis, change = () => {}) {
  if (!speech) return () => {};
  const quiet = () => {
    if (!button.hasAttribute('data-reading')) return;
    button.removeAttribute('data-reading');
    change(false);
  };
  const stop = () => {
    speech.cancel();
    quiet();
  };
  // 裝置有語音清單卻沒有中文時，唸出來會是怪腔，按鈕就不出現。
  const offer = () => {
    // 換頁後舊按鈕已經不在畫面上，不用再等語音清單。
    if (button.isConnected === false) return speech.removeEventListener?.('voiceschanged', offer);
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
    line.onend = line.onerror = quiet;
    button.setAttribute('data-reading', '');
    change(true);
    active = stop;
    speech.speak(line);
  });
  return stop;
}
