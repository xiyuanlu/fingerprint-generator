function encodeBase64Utf8(input: string): string {
  // 支持中文等多字节字符
  // eslint-disable-next-line unicorn/prefer-code-point
  const utf8 = unescape(encodeURIComponent(input));
  return btoa(utf8);
}

export function buildFofaUrl(query: string): string {
  const qbase64 = encodeBase64Utf8(query);
  return `https://fofa.info/result?qbase64=${encodeURIComponent(qbase64)}`;
}

