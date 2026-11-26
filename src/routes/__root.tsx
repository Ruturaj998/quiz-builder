import { Outlet, createRootRoute } from '@tanstack/react-router'

export const Route = createRootRoute({
  component: () => (
    <div className="min-h-screen bg-linear-to-br from-indigo-100 via-slate-100 to-violet-200 flex items-center justify-center p-3 sm:p-6">
      <Outlet />
    </div>
  ),
})
