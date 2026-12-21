"use client";
import { useState, type Ref } from "react";
import styled from "@emotion/styled";
import Image from "next/image";

// Keep only the selected thumbnail, independent of the browser HTTP cache.
// A direct visit has no preview. Never hold a reference to a detached feed.
let preview: { id: number; src: string } | undefined;

export function rememberPreview(id: number, image: HTMLImageElement | null) {
  preview = undefined;
  if (!image?.naturalWidth) return;
  const canvas = document.createElement("canvas");
  const scale = Math.min(
    1,
    400 / Math.max(image.naturalWidth, image.naturalHeight),
  );
  canvas.width = Math.round(image.naturalWidth * scale);
  canvas.height = Math.round(image.naturalHeight * scale);
  const context = canvas.getContext("2d");
  if (!context) return;
  try {
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    preview = { id, src: canvas.toDataURL("image/jpeg", 0.85) };
  } catch {
    // A browser that blocks canvas readback must still allow navigation.
  }
}

const Frame = styled.div`
  position: relative;
  overflow: hidden;
  background: linear-gradient(135deg, #537c82, #a8bdb3 58%, #efb582);
  background-position: center;
  background-size: cover;
  border-radius: var(--radius);
  aspect-ratio: 1.65;
  img {
    object-fit: cover;
  }
`;
export function Cover({
  ref,
  id,
  large = false,
  reader = false,
  list = false,
  eager = false,
}: {
  ref?: Ref<HTMLImageElement>;
  id: number;
  large?: boolean;
  reader?: boolean;
  list?: boolean;
  eager?: boolean;
}) {
  const [thumbnail] = useState(() =>
    reader && preview?.id === id ? preview : undefined,
  );
  const [failed, setFailed] = useState<number | null>(null);
  return (
    <Frame
      className="cover"
      style={
        thumbnail?.id === id
          ? { backgroundImage: `url(${thumbnail.src})` }
          : undefined
      }
    >
      {failed !== id && (
        <Image
          ref={ref}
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
