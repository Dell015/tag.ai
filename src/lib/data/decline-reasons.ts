/**
 * Reasons the admin picks from when declining a coin payment (D97). Each says what went wrong and what the
 * buyer should do, so they can fix it without asking. The text is sent as is to the buyer's inbox and Shop.
 */
export const DECLINE_REASONS: { id: string; label: string; text: string }[] = [
  { id: 'none', label: 'No payment found', text: 'We did not find a payment for this amount. If you paid, upload a screenshot of your receipt and send a new request.' },
  { id: 'amount', label: 'Wrong amount', text: 'The amount you sent did not match the package. Pay the exact amount shown, then send a new request.' },
  { id: 'ref', label: 'Reference code missing', text: 'The reference code was not in the payment note, so we could not match it. Upload your receipt with a new request, or pay again with the code in the note.' },
  { id: 'receipt', label: 'Receipt unclear', text: 'We could not read the receipt. Upload a clear screenshot that shows the amount, the date and the reference number.' },
  { id: 'account', label: 'Paid to the wrong account', text: 'The payment went to a different account. Only pay to the QR shown in TagAi.' },
  { id: 'duplicate', label: 'Already counted', text: 'This payment was already counted on another request, so your coins are already in. Nothing else to do.' },
];

/** The reason sent to the buyer: the preset's text, plus the admin's own note if any. */
export const declineText = (id: string | null, note: string): string => {
  const base = DECLINE_REASONS.find((r) => r.id === id)?.text ?? '';
  const extra = note.trim();
  return [base, extra ? `Note from TagAi: ${extra}` : ''].filter(Boolean).join(' ').slice(0, 400);
};
