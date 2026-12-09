const PRIVATE = /^\/(inicio|projetos|reunioes|documentos|configuracoes)(?=$|[/?#])/;

/** Puts the company code in front of an app path. Anything else is returned untouched. */
export const wsPath = (code: string | null | undefined, href: string) =>
  code && PRIVATE.test(href) ? `/e/${code}${href}` : href;

export const codeOf = (path: string) => path.match(/^\/e\/([^/]+)/)?.[1];

export const stripWs = (path: string) => path.replace(/^\/e\/[^/]+/, "");

/** Invite code from a pasted link (or the bare code); null when it is neither. */
export function inviteToken(input: string) {
  const text = input.trim();
  const token = text.match(/\/convite\/([^/?#]+)/)?.[1] ?? text;
  // 43 characters (base64url of 32 bytes) or the 36 of links created before the hash.
  return /^[A-Za-z0-9_-]{36,64}$/.test(token) ? token : null;
}
