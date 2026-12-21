import Image from "next/image";

export default function BrandMark({ size = 40 }: { size?: number }) {
  return <Image src="/brand/mark.svg" alt="" width={size} height={size} unoptimized className="shrink-0" />;
}
