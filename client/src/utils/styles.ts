import type React from 'react';
import type { ElementStyles } from '../types';

/** Convert ElementStyles to React CSSProperties (with 3D transforms combined cleanly) */
export function stylesToCSS(styles: ElementStyles): React.CSSProperties {
  const css: React.CSSProperties = { ...(styles as React.CSSProperties) };

  const transforms: string[] = [];
  if (styles.perspective) transforms.push(`perspective(${styles.perspective})`);
  if (styles.rotateX) transforms.push(`rotateX(${styles.rotateX})`);
  if (styles.rotateY) transforms.push(`rotateY(${styles.rotateY})`);
  if (styles.rotateZ) transforms.push(`rotateZ(${styles.rotateZ})`);
  if (styles.translateZ) transforms.push(`translateZ(${styles.translateZ})`);

  if (transforms.length > 0) {
    css.transform = transforms.join(' ');
  }
  if (styles.transformStyle) {
    (css as Record<string, unknown>).transformStyle = styles.transformStyle;
  }
  return css;
}
