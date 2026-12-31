import Image from "next/image";

import { cn } from "@/lib/utils";

export function LoadingState({
  className,
  label = "Cargando...",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-h-64 flex-1 flex-col items-center justify-center p-6 text-center",
        className
      )}
      role="status"
    >
      <Image
        src="/hemia-loader.svg"
        width={256}
        height={180}
        alt=""
        unoptimized
        className="h-[180px] w-64 max-w-none dark:hidden"
      />
      <Image
        src="/hemia-loader-dark.svg"
        width={256}
        height={180}
        alt=""
        unoptimized
        className="hidden h-[180px] w-64 max-w-none dark:block"
      />
      <p className="text-sm font-medium text-foreground">{label}</p>
    </div>
  );
}
