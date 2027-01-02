/** Turns a native refusal or rejection into the same recoverable answer for the sheet. */
export async function existingAnswerOutcome(
  answer: () => Promise<{ ok: boolean }>,
  action: string,
  own: boolean,
): Promise<'failed' | 'kept' | 'answered'> {
  try {
    const result = await answer();
    if (!result.ok) return 'failed';
    return action === 'keep' && !own ? 'kept' : 'answered';
  } catch {
    return 'failed';
  }
}
