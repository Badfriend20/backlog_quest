import { useState } from "react";
import styled from "styled-components";
import { validCover } from "../../kernel/activityTools";
import { Icon } from "./Icon";

type Kind = "activity" | "resource" | "channel";
type Size = "tiny" | "regular" | "large";

const sizes = {
  tiny: [32, 24],
  regular: [56, 36],
  large: [96, 56],
} as const;

const Media = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: 100%;
  min-width: 0;
  vertical-align: middle;
  overflow-wrap: anywhere;
`;

const Frame = styled.span<{ $size: Size }>`
  display: inline-grid;
  place-items: center;
  flex-shrink: 0;
  width: ${({ $size }) => sizes[$size][0]}px;
  height: ${({ $size }) => sizes[$size][1]}px;
  overflow: hidden;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--panel-2);
  color: var(--muted);

  img,
  svg {
    grid-area: 1 / 1;
  }

  img {
    display: block;
    width: 100%;
    height: 100%;
    min-width: 0;
    object-fit: contain;
  }

  @media (max-width: 380px) {
    width: ${({ $size }) => ($size === "large" ? 72 : sizes[$size][0])}px;
  }
`;

const Label = styled.span`
  min-width: 0;
  overflow-wrap: anywhere;
`;

export function EntityThumbnail({
  src,
  kind = "activity",
  size = "regular",
  label,
  eager = false,
}: {
  src?: string;
  kind?: Kind;
  size?: Size;
  label?: string;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState<string>();
  const [loaded, setLoaded] = useState<string>();
  const showImage = validCover(src) && failed !== src;
  const ready = showImage && loaded === src;
  const icon = kind === "resource" ? "platforms" : "library";
  return (
    <Media>
      <Frame $size={size} aria-hidden="true">
        {!ready && <Icon name={icon} size={size === "tiny" ? 14 : 20} />}
        {showImage && (
          <img
            src={src}
            alt=""
            width={sizes[size][0]}
            height={sizes[size][1]}
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            referrerPolicy="no-referrer"
            style={{ opacity: ready ? 1 : 0 }}
            onLoad={() => setLoaded(src)}
            onError={() => setFailed(src)}
          />
        )}
      </Frame>
      {label && <Label>{label}</Label>}
    </Media>
  );
}
