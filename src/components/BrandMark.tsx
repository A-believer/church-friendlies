import Image from "next/image";

export default function BrandMark({ size = 40 }: { size?: number }) {
  return <Image src="/icon.svg" alt="" width={size} height={size} unoptimized className="shrink-0" />;
}
