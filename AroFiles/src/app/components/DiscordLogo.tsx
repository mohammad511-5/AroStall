import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import discordLogo from '../../imports/discord-logo.png';

export function DiscordLogo({ className = 'size-5' }: { className?: string }) {
  const [failed, setFailed] = useState(false);
  const sizing = `${className} shrink-0`;

  return failed
    ? <MessageCircle aria-hidden="true" className={`${sizing} text-[#858cff]`} />
    : <img src={discordLogo} alt="" width={512} height={512} className={`${sizing} object-contain`} onError={() => setFailed(true)} />;
}
