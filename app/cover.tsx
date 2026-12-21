import Image from "next/image";

export default function Cover({
  id,
  large = false,
  list = false,
  eager = false,
}: {
  id: number;
  large?: boolean;
  list?: boolean;
  eager?: boolean;
}) {
  const file = ((id - 1) % 21) + 1;
  return (
    <div className="cover">
      <Image
        alt=""
        src={`/covers/${file}.webp`}
        fill
        preload={large}
        loading={eager ? "eager" : undefined}
        sizes={
          large
            ? "(min-width: 1300px) 1200px, 94vw"
            : list
              ? "(max-width: 640px) 104px, 230px"
              : "(max-width: 640px) 94vw, (max-width: 960px) 45vw, (min-width: 1300px) 384px, 31vw"
        }
      />
    </div>
  );
}
