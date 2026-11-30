import crypto from 'node:crypto';

export type PublicIdPrefix = 'usr' | 'biz' | 'ses' | 'aud' | 'mem' | 'acc' | 'jrn' | 'tx' | 'cnt' | 'kht' | 'alc' | 'cses' | 'csh' | 'vch' | 'expcat' | 'prd' | 'cat' | 'loc' | 'smv' | 'seq' | 'sinv' | 'pinv' | 'trm' | 'pses' | 'pchk' | 'rcp' | 'bn' | 'tmpl' | 'rem' | 'cmp' | 'comm' | 'bkp';

/**
 * Generates a cryptographically strong, URL-safe, time-ordered public identifier.
 * Example output: usr_lwt45m2_8f293b0a7c41498b
 */
export function generatePublicId(prefix: PublicIdPrefix): string {
  const timePart = Date.now().toString(36);
  const randomPart = crypto.randomBytes(8).toString('hex');
  return `${prefix}_${timePart}_${randomPart}`;
}
