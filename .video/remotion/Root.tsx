import React from "react";
import { Composition } from "remotion";
import { SuprboxAd, SUPRBOX_AD_TOTAL } from "./SuprboxAd";
import { FPS, WIDTH, HEIGHT } from "./theme";

export const Root: React.FC = () => (
  <>
    <Composition
      id="SuprboxAd"
      component={SuprboxAd}
      durationInFrames={SUPRBOX_AD_TOTAL}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
  </>
);
