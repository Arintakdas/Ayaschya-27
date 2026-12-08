const challengeStore = new Map<string, { challenge: string; expiresAt: number }>();

export function setMasterWebAuthnChallenge(email: string, challenge: string) {
  challengeStore.set(email, {
    challenge,
    expiresAt: Date.now() + 5 * 60 * 1000,
  });
}

export function consumeMasterWebAuthnChallenge(email: string): string | null {
  const rec = challengeStore.get(email);
  if (!rec || rec.expiresAt < Date.now()) {
    challengeStore.delete(email);
    return null;
  }
  challengeStore.delete(email);
  return rec.challenge;
}
