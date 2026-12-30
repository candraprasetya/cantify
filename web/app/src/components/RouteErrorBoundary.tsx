import { isRouteErrorResponse, useRouteError } from 'react-router';
import { PrefetchLink } from '@/components/PrefetchLink';
import { stateStyles } from '@/components/music/States';
import { isChunkLoadError } from '@/lib/chunkRecovery';

/**
 * Fallback UI for route-level failures (including stale lazy chunks when
 * offline or after a reload cooldown) so users never see React Router's raw
 * "Unexpected Application Error!" screen.
 */
export function RouteErrorBoundary() {
  const error = useRouteError();
  const chunkError = isChunkLoadError(error);

  const title = chunkError ? 'Couldn’t load this page' : 'Something went wrong';
  let detail: string;
  if (chunkError) {
    detail = 'A new version of Cantify may have been deployed, or your connection dropped. Reload to get the latest files.';
  } else if (isRouteErrorResponse(error)) {
    detail = error.statusText || `Error ${error.status}`;
  } else if (error instanceof Error) {
    detail = error.message;
  } else {
    detail = 'An unexpected error occurred.';
  }

  return (
    <div className={stateStyles.state}>
      <p className={stateStyles.title}>{title}</p>
      <p className={stateStyles.detail}>{detail}</p>
      <div className="mt-3 flex items-center gap-3">
        <button type="button" className={stateStyles.button} onClick={() => window.location.reload()}>
          Reload
        </button>
        <PrefetchLink to="/home" className="mt-3 type-body-emphasized text-key hover:underline">
          Go to Home
        </PrefetchLink>
      </div>
    </div>
  );
}
