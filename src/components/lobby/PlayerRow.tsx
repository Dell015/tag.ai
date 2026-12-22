import { Avatar, Icon } from '@/components/ui';

/** One player in the lobby, in seat order (D96): the seat number, and arrows for the host to move them. */
export function PlayerRow({ name, avatar, isHost, isGuest, isYou, onRemove, seat, onUp, onDown }: {
  name: string; avatar: string; isHost?: boolean; isGuest?: boolean; isYou?: boolean; onRemove?: () => void;
  seat?: number; onUp?: () => void; onDown?: () => void;
}) {
  const arrow = 'flex h-tap w-10 items-center justify-center rounded-lg text-muted active:bg-raised active:text-text disabled:opacity-20';
  return (
    <li className="flex min-h-[4.75rem] items-center gap-3 border-b-2 border-line/60 py-2">
      {seat !== undefined && <span aria-label={`Seat ${seat}`} className="sign w-6 shrink-0 text-center text-xl text-muted">{seat}</span>}
      <Avatar value={avatar} name={name} size={52} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-2xl font-extrabold">{name}{isYou && <span className="ml-2 text-base font-semibold text-muted">you</span>}</div>
        <div className="text-base text-muted">{seat === 1 ? 'Plays first' : isHost ? 'Host' : isGuest ? 'Player' : 'Joined'}</div>
      </div>
      {(onUp || onDown) && (
        <span className="flex shrink-0">
          <button onClick={onUp} disabled={!onUp} aria-label={`Move ${name} up a seat`} className={arrow}><Icon name="back" size={20} className="rotate-90" /></button>
          <button onClick={onDown} disabled={!onDown} aria-label={`Move ${name} down a seat`} className={arrow}><Icon name="back" size={20} className="-rotate-90" /></button>
        </span>
      )}
      {onRemove && (
        <button onClick={onRemove} aria-label={`Remove ${name}`} className="flex h-tap w-tap items-center justify-center text-muted active:text-text"><Icon name="close" /></button>
      )}
    </li>
  );
}
