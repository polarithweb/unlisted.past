import DOMPurify from 'dompurify';

const ALLOWED_TAGS = [
  'h2',
  'h3',
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'blockquote',
  'ul',
  'ol',
  'li',
  'a',
  'hr',
  'figure',
  'figcaption',
  'img',
  'sup',
  'sub',
];

const ALLOWED_ATTR = ['href', 'target', 'rel', 'src', 'alt', 'title', 'referrerpolicy'];

/**
 * Validates that a URL strictly uses http: or https: protocol (blocks javascript:, data:, vbscript:, etc.).
 */
export function isSafeHttpUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Sanitizes rich-text editorial HTML with DOMPurify and enforces safe external link and image protocols.
 */
export function sanitizeEditorialHtml(dirtyHtml: string): string {
  const clean = DOMPurify.sanitize(dirtyHtml, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
    ALLOWED_URI_REGEXP: /^https?:\/\//i,
  });

  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return clean;
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(clean, 'text/html');

  doc.querySelectorAll('a').forEach((anchor) => {
    const href = anchor.getAttribute('href') || '';
    if (!isSafeHttpUrl(href)) {
      anchor.removeAttribute('href');
    } else {
      anchor.setAttribute('target', '_blank');
      anchor.setAttribute('rel', 'noopener noreferrer');
    }
  });

  doc.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src') || '';
    if (!isSafeHttpUrl(src)) {
      img.remove();
    } else {
      img.setAttribute('referrerpolicy', 'no-referrer');
      img.setAttribute('loading', 'lazy');
    }
  });

  return doc.body.innerHTML;
}

export function stripHtmlToText(html: string): string {
  if (!html) return '';
  if (typeof window !== 'undefined' && typeof DOMParser !== 'undefined') {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
  }
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function calculateReadingStats(html: string): {
  wordCount: number;
  readingTimeMinutes: number;
} {
  const plain = stripHtmlToText(html);
  const words = plain ? plain.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const readingTimeMinutes = Math.max(1, Math.ceil(wordCount / 220));
  return { wordCount, readingTimeMinutes };
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
}

/**
 * Pure TypeScript SHA-256 fallback for environments where Web Crypto subtle API is unavailable.
 */
function sha256Fallback(ascii: string): string {
  const rightRotate = (value: number, amount: number) => (value >>> amount) | (value << (32 - amount));
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let result = '';

  const words: number[] = [];
  const bytes = new TextEncoder().encode(ascii);
  const bitLength = bytes.length * 8;

  const hash: number[] = [];
  const k: number[] = [];
  let primeCounter = 0;

  const isComposite: Record<number, number> = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) {
        isComposite[i] = candidate;
      }
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  const padded = new Uint8Array(bytes.length + 1);
  padded.set(bytes);
  padded[bytes.length] = 0x80;

  const totalLen = Math.ceil((padded.length + 8) / 64) * 64;
  const buf = new Uint8Array(totalLen);
  buf.set(padded);

  for (let i = 0; i < buf.length; i++) {
    words[i >> 2] = (words[i >> 2] || 0) | (buf[i] << ((3 - (i % 4)) * 8));
  }
  words[words.length - 2] = Math.floor(bitLength / maxWord);
  words[words.length - 1] = bitLength >>> 0;

  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);

    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];

      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));

      hash.unshift((temp1 + temp2) | 0);
      hash[4] = (hash[4] + temp1) | 0;
      hash.pop();
    }

    for (let i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

const ADMIN_PASS_DIGEST = '0d02dd7992775b6ffba84dd0ba0d43965db4c9084a60fb9a07ddc40e5ba1aaab';

/**
 * Case-sensitive passphrase verification using SHA-256 digest comparison.
 */
export async function verifyAdminPassphrase(candidate: string): Promise<boolean> {
  if (!candidate) return false;
  let hexDigest = '';
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(candidate);
    const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
    hexDigest = Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } else {
    hexDigest = sha256Fallback(candidate);
  }
  // Constant-time length & character comparison
  if (hexDigest.length !== ADMIN_PASS_DIGEST.length) return false;
  let diff = 0;
  for (let i = 0; i < hexDigest.length; i++) {
    diff |= hexDigest.charCodeAt(i) ^ ADMIN_PASS_DIGEST.charCodeAt(i);
  }
  return diff === 0;
}
