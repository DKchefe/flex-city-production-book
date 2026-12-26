import { User } from "lucide-react";

import { cn } from "@/lib/utils";

export function AvatarPerfil({ src, className }: { src?: string | undefined; className?: string }) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-gold/40 bg-primary/20 text-gold",
        className,
      )}
    >
      {src ? (
        <img src={src} alt="Avatar do perfil" className="size-full object-cover" />
      ) : (
        <User className="size-1/2" />
      )}
    </span>
  );
}
