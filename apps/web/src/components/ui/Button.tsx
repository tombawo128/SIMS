import React from 'react';
import { Button } from '../ui';

/**
 * Compatibility entry point.
 * All application buttons now use the shared semantic variants and sizing
 * from components/ui.tsx so styling cannot drift between imports.
 */
export { Button };
export type ButtonProps = React.ComponentProps<typeof Button>;
export type ButtonVariant = NonNullable<ButtonProps['variant']>;
export type ButtonSize = NonNullable<ButtonProps['size']>;
