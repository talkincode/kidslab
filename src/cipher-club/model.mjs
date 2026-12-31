// 密码社：凯撒密码按固定位移替换字母，末尾绕回开头。解密向相反方向移动同样的位移。
export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const PLAIN = 'MEET AT TREE';
export const CIPHER_NOTE = 'HQZG WTTR';
export const DECODE_KEY = 5;
// 正确选项不放在第一位。
export const DECODE_ANSWERS = ['CODE ROOM', 'CLUB ROOM', 'CLUB ROOF', 'BLUE ROOM'];
export const DECODE_ANSWER = 'CLUB ROOM';
export const FREQUENCIES = [
  { letter: 'H', count: 11 },
  { letter: 'V', count: 4 },
  { letter: 'W', count: 4 },
  { letter: 'P', count: 3 },
  { letter: 'K', count: 2 },
  { letter: 'D', count: 2 },
];
export const LETTER_CHOICES = ['K', 'H', 'V', 'W'];
export const FREQUENT = 'H';
export const MAPPING_CHOICES = ['H→T', 'H→E', 'H→A', 'H→O'];
export const MAPPING = 'H→E';
export const CRACKED = 'MEET ME AFTER SCHOOL. KEEP THE MESSAGE SECRET.';
export const CRACK_KEY = 3;

export function caesar(text, shift) {
  const n = ((shift % 26) + 26) % 26;
  return [...text].map((letter) => {
    const index = ALPHABET.indexOf(letter);
    if (index < 0) return letter;
    return ALPHABET[(index + n) % 26];
  }).join('');
}

export function checkSeal(key) {
  return { ok: key === 3, key, cipher: caesar(PLAIN, key) };
}

export function checkDecode(answer) {
  return { ok: answer === DECODE_ANSWER, answer, plain: caesar(CIPHER_NOTE, -DECODE_KEY) };
}

export function checkFrequent(letter) {
  return { ok: letter === FREQUENT, letter };
}

export function checkMapping(choice) {
  return { ok: choice === MAPPING, choice, key: CRACK_KEY };
}
