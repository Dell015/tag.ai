import { toast } from '@/components/ui';
import { appOrigin } from '@/lib/app-url';

/** Copies TagAi's address, for people who opened it inside Messenger or Instagram and need a real browser. */
export async function copyAppLink(): Promise<void> {
  const link = appOrigin();
  try { await navigator.clipboard.writeText(link); toast('Link copied', { tone: 'ok' }); return; } catch { /* some of these browsers refuse, try the old way */ }
  const box = document.createElement('textarea');
  box.value = link; box.style.position = 'fixed'; box.style.opacity = '0';
  document.body.appendChild(box); box.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch { /* not allowed either */ }
  box.remove();
  if (ok) toast('Link copied', { tone: 'ok' }); else toast('Could not copy the link.', {});
}
