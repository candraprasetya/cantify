import { Navigate, type RouteObject } from 'react-router';
import { RouteErrorBoundary } from '@/components/RouteErrorBoundary';
import { notFound, pageElement, pages } from '@/pageRegistry';
import { AppShell } from '@/shell/AppShell';

export const routes: RouteObject[] = [
  {
    element: <AppShell />,
    errorElement: <RouteErrorBoundary />,
    children: [
      { index: true, element: <Navigate to="/home" replace /> },
      ...pages.map((page) => ({ path: page.path, element: pageElement(page), errorElement: <RouteErrorBoundary /> })),
      { path: notFound.path, element: pageElement(notFound), errorElement: <RouteErrorBoundary /> },
    ],
  },
];
