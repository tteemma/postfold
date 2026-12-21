"use client";
import { useState } from "react";
import styled from "@emotion/styled";
import Image from "next/image";

const Frame = styled.div`
  position: relative;
  overflow: hidden;
  background: linear-gradient(135deg, #537c82, #a8bdb3 58%, #efb582);
  border-radius: var(--radius);
  aspect-ratio: 1.65;
  img {
    object-fit: cover;
  }
`;
export function Cover({
  id,
  large = false,
  reader = false,
  list = false,
  eager = false,
}: {
  id: number;
  large?: boolean;
  reader?: boolean;
  list?: boolean;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState<number | null>(null);
  return (
    <Frame className="cover">
      {failed !== id && (
        <Image
          key={id}
          onError={() => setFailed(id)}
          alt=""
          src={`/api/covers/${id}`}
          fill
          preload={large || reader}
          loading={eager ? "eager" : undefined}
          sizes={
            reader
              ? "(min-width: 904px) 830px, 94vw"
              : large
                ? "(min-width: 1300px) 1200px, 94vw"
                : list
                  ? "(max-width: 640px) 104px, 230px"
                  : "(max-width: 640px) 94vw, (max-width: 960px) 45vw, (min-width: 1300px) 384px, 31vw"
          }
        />
      )}
    </Frame>
  );
}
