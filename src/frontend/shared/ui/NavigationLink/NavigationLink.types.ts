import type Link from 'next/link';
import type { ComponentProps } from 'react';

/** Сохраняет контракт Next Link, включая объектный адрес и onNavigate. */
export type NavigationLinkProps = ComponentProps<typeof Link>;
