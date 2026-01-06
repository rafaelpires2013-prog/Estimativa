'use client';

import { Suspense } from 'react';
import AdminPanel from './(admin-panel)/route';
import { Loader2 } from 'lucide-react';

function AdminLoading() {
    return (
        <div className="flex h-screen w-full items-center justify-center bg-background">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    )
}

function AdminPageInternal() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AdminPanel />
    </Suspense>
  );
}

export default AdminPageInternal;
